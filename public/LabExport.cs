// Indicador de solo lectura para NinjaTrader 8.
// Copia velas cerradas y las órdenes que ya se ejecutaron. No envía órdenes ni recalcula la Nube, la EMA ni el NCAT.
// Si el indicador instalado no responde, la vela sale igual y el indicador queda sin valor.

#region Using declarations
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Net;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Media;
using NinjaTrader.Cbi;
using NinjaTrader.Data;
using NinjaTrader.NinjaScript;
#endregion

namespace NinjaTrader.NinjaScript.Indicators
{
	public class LabExport : Indicator
	{
		private readonly Queue<string> pending = new Queue<string>();
		private readonly HashSet<string> sent = new HashSet<string>();
		private readonly object gate = new object();
		private Thread worker;
		private bool running;
		private bool warnedTimeframe;
		private object emaFast;
		private object emaSlow;
		private object nube;
		private object ncat;

		protected override void OnStateChange()
		{
			if (State == State.SetDefaults)
			{
				Name = "LabExport";
				Description = "Envía velas cerradas y la orden ya ejecutada: lado, precios, tipo y puntos. No envía órdenes.";
				Calculate = Calculate.OnBarClose;
				IsOverlay = true;
				DisplayInDataBox = false;
				DrawOnPricePanel = false;
				IsSuspendedWhileInactive = true;
				ApiUrl = "http://127.0.0.1:3010";
				Token = "";
				MaxHistoricalBars = 300;
				IncludeIndicators = true;
				FastPeriod = 9;
				SlowPeriod = 20;
				OriginMode = "AUTO";
			}
			else if (State == State.DataLoaded)
			{
				if (IncludeIndicators)
					AttachInstalledIndicators();
				running = true;
				worker = new Thread(SendLoop);
				worker.IsBackground = true;
				worker.Name = "LabExport";
				worker.Start();
				RememberConnection();
				AttachExecutions();
			}
			else if (State == State.Terminated)
			{
				DetachExecutions();
				running = false;
				lock (gate)
					Monitor.PulseAll(gate);
				if (worker != null && worker.IsAlive)
					worker.Join(1500);
			}
		}

		protected override void OnBarUpdate()
		{
			if (CurrentBar < 0)
				return;

			string timeframe = MapTimeframe();
			if (timeframe == null)
			{
				if (!warnedTimeframe)
				{
					Print("LabExport: esta temporalidad no está en el plan. Usa 2M, 5M, 15M, 30M, 1H, 2H, 4H, D o W.");
					warnedTimeframe = true;
				}
				return;
			}

			if (State == State.Historical && CurrentBar < Bars.Count - MaxHistoricalBars)
				return;

			DateTime start = ToUtc(Time[0]);
			DateTime end = BarEnd(start);
			if (end <= start)
				return;

			string key = string.Format(
				CultureInfo.InvariantCulture,
				"nt8|{0}|{1}|{2}|{3:yyyy-MM-ddTHH:mm:ss.fffZ}",
				Instrument.MasterInstrument.Name,
				timeframe,
				Instrument.FullName,
				start);

			lock (gate)
			{
				if (sent.Contains(key))
					return;
				sent.Add(key);
				pending.Enqueue(BuildBatch(timeframe, start, end, key));
				Monitor.Pulse(gate);
			}
		}

		private void AttachInstalledIndicators()
		{
			emaFast = CallIndicator("Ema8EstrategiaJ", new object[] { FastPeriod, Brushes.Transparent, Brushes.Transparent, false });
			emaSlow = CallIndicator("Ema8EstrategiaJ", new object[] { SlowPeriod, Brushes.Transparent, Brushes.Transparent, false });
			nube = CallIndicator("NubeEstrategiaJ", new object[]
			{
				false, 0, Brushes.Transparent, Brushes.Transparent, false, 0, Brushes.Transparent, Brushes.Transparent,
				false, "", false, Brushes.Transparent, Brushes.Transparent, Brushes.Transparent, Brushes.Transparent
			});
			ncat = CallIndicator("ncatRSD", new object[0]);

			if (emaFast == null)
				Print("LabExport: Ema8EstrategiaJ no respondió. Las velas salen sin EMA.");
			if (nube == null)
				Print("LabExport: NubeEstrategiaJ no respondió. Las velas salen sin Nube.");
			if (ncat == null)
				Print("LabExport: ncatRSD no respondió. Las velas salen sin NCAT.");
		}

		private object CallIndicator(string methodName, object[] args)
		{
			try
			{
				foreach (MethodInfo method in typeof(Indicator).GetMethods(BindingFlags.Instance | BindingFlags.Public))
				{
					if (method.Name != methodName)
						continue;
					ParameterInfo[] parameters = method.GetParameters();
					if (parameters.Length != args.Length)
						continue;
					if (parameters.Length > 0 && parameters[0].ParameterType.Name.IndexOf("ISeries", StringComparison.Ordinal) >= 0)
						continue;
					return method.Invoke(this, args);
				}
			}
			catch (Exception ex)
			{
				Print("LabExport: " + methodName + " " + ex.GetBaseException().Message);
			}
			return null;
		}

		private string BuildBatch(string timeframe, DateTime start, DateTime end, string key)
		{
			string origin = OriginMode == "AUTO"
				? (State == State.Historical ? "HISTORICAL" : "LIVE")
				: OriginMode;
			string indicators = IncludeIndicators ? IndicatorJson(start) : "";
			var json = new StringBuilder();
			json.Append("{\"idempotencyKey\":").Append(Js(key));
			json.Append(",\"origin\":").Append(Js(origin));
			json.Append(",\"source\":\"ninja-lab-export\",\"synthetic\":false");
			json.Append(",\"instrument\":").Append(Js(Instrument.MasterInstrument.Name));
			json.Append(",\"contractCode\":").Append(Js(Instrument.FullName));
			json.Append(",\"bars\":[{");
			json.Append("\"timeframe\":").Append(Js(timeframe));
			json.Append(",\"startUtc\":").Append(Js(start.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture)));
			json.Append(",\"endUtc\":").Append(Js(end.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture)));
			json.Append(",\"open\":").Append(Js(Num(Open[0])));
			json.Append(",\"high\":").Append(Js(Num(High[0])));
			json.Append(",\"low\":").Append(Js(Num(Low[0])));
			json.Append(",\"close\":").Append(Js(Num(Close[0])));
			json.Append(",\"volume\":").Append(Js(Num(Volume[0])));
			json.Append(",\"state\":\"CLOSED\"");
			if (indicators.Length > 0)
				json.Append(",\"indicators\":[").Append(indicators).Append("]");
			json.Append("}]}");
			return json.ToString();
		}

		private string IndicatorJson(DateTime observedAt)
		{
			var parts = new List<string>();
			AddPlot(parts, "EMA" + FastPeriod.ToString(CultureInfo.InvariantCulture), emaFast, observedAt);
			AddPlot(parts, "EMA" + SlowPeriod.ToString(CultureInfo.InvariantCulture), emaSlow, observedAt);
			AddPlot(parts, "NUBE", nube, observedAt);
			AddPlot(parts, "NCAT", ncat, observedAt);
			return string.Join(",", parts.ToArray());
		}

		private void AddPlot(List<string> parts, string code, object source, DateTime observedAt)
		{
			string stamp = observedAt.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture);
			string values = ReadPlots(source);
			if (values == null)
			{
				parts.Add("{\"code\":" + Js(code) + ",\"observedAt\":" + Js(stamp) + ",\"availableAt\":" + Js(stamp) + ",\"values\":null,\"quality\":\"NOT_EXPOSED\"}");
				return;
			}
			parts.Add("{\"code\":" + Js(code) + ",\"observedAt\":" + Js(stamp) + ",\"availableAt\":" + Js(stamp) + ",\"values\":{" + values + "},\"quality\":\"OBSERVED\"}");
		}

		private string ReadPlots(object source)
		{
			Indicator host = source as Indicator;
			if (host == null || host.Values == null)
				return null;
			var pairs = new List<string>();
			int count = host.Values.Length;
			for (int plot = 0; plot < count; plot++)
			{
				if (host.Values[plot] == null || host.Values[plot].Count == 0)
					continue;
				double value = host.Values[plot][0];
				if (double.IsNaN(value) || double.IsInfinity(value))
					continue;
				pairs.Add("\"plot" + plot.ToString(CultureInfo.InvariantCulture) + "\":" + Num(value));
			}
			if (pairs.Count == 0)
				return null;
			return string.Join(",", pairs.ToArray());
		}

		private void SendLoop()
		{
			while (running || PendingCount() > 0)
			{
				string body = null;
				lock (gate)
				{
					while (pending.Count == 0 && running)
						Monitor.Wait(gate, 1000);
					if (pending.Count > 0)
						body = pending.Dequeue();
				}
				if (body == null)
					continue;
				if (!Post(body))
				{
					lock (gate)
						pending.Enqueue(body);
					Thread.Sleep(2000);
				}
			}
		}

		private int PendingCount()
		{
			lock (gate)
				return pending.Count;
		}

		private bool Post(string body)
		{
			if (string.IsNullOrWhiteSpace(ApiUrl) || string.IsNullOrWhiteSpace(Token))
			{
				Print("LabExport: falta la URL o el token. La vela queda en espera.");
				return false;
			}
			try
			{
				string url = ApiUrl.TrimEnd('/') + "/ingest/batches";
				var request = (HttpWebRequest)WebRequest.Create(url);
				request.Method = "POST";
				request.ContentType = "application/json";
				request.Headers.Add("x-ingest-token", Token.Trim());
				request.Timeout = 4000;
				byte[] bytes = Encoding.UTF8.GetBytes(body);
				request.ContentLength = bytes.Length;
				using (var stream = request.GetRequestStream())
					stream.Write(bytes, 0, bytes.Length);
				using (var response = (HttpWebResponse)request.GetResponse())
					return (int)response.StatusCode >= 200 && (int)response.StatusCode < 300;
			}
			catch (WebException ex)
			{
				var http = ex.Response as HttpWebResponse;
				if (http != null && (int)http.StatusCode == 409)
				{
					Print("LabExport: la misma vela llegó con otros valores. No se reenvió.");
					return true;
				}
				Print("LabExport: no se pudo enviar. " + ex.Message);
				return false;
			}
			catch (Exception ex)
			{
				Print("LabExport: " + ex.Message);
				return false;
			}
		}

		private string MapTimeframe()
		{
			if (BarsPeriod.BarsPeriodType == BarsPeriodType.Minute)
			{
				if (BarsPeriod.Value == 2) return "2M";
				if (BarsPeriod.Value == 5) return "5M";
				if (BarsPeriod.Value == 15) return "15M";
				if (BarsPeriod.Value == 30) return "30M";
				if (BarsPeriod.Value == 60) return "1H";
				if (BarsPeriod.Value == 120) return "2H";
				if (BarsPeriod.Value == 240) return "4H";
			}
			if (BarsPeriod.BarsPeriodType == BarsPeriodType.Day && BarsPeriod.Value == 1)
				return "D";
			if (BarsPeriod.BarsPeriodType == BarsPeriodType.Week && BarsPeriod.Value == 1)
				return "W";
			return null;
		}

		private DateTime BarEnd(DateTime startUtc)
		{
			if (BarsPeriod.BarsPeriodType == BarsPeriodType.Minute)
				return startUtc.AddMinutes(BarsPeriod.Value);
			if (BarsPeriod.BarsPeriodType == BarsPeriodType.Day)
				return startUtc.AddDays(BarsPeriod.Value);
			return startUtc.AddDays(7);
		}

		private DateTime ToUtc(DateTime barTime)
		{
			DateTime unspecified = DateTime.SpecifyKind(barTime, DateTimeKind.Unspecified);
			TimeZoneInfo zone = Bars.TradingHours != null && Bars.TradingHours.TimeZoneInfo != null
				? Bars.TradingHours.TimeZoneInfo
				: TimeZoneInfo.Local;
			return TimeZoneInfo.ConvertTimeToUtc(unspecified, zone);
		}

		private static string Num(double value)
		{
			return value.ToString("0.########", CultureInfo.InvariantCulture);
		}

		private static string Js(string value)
		{
			if (value == null)
				return "null";
			return "\"" + value.Replace("\\", "\\\\").Replace("\"", "\\\"") + "\"";
		}

		private void RememberConnection()
		{
			lock (orderGate)
			{
				sharedUrl = ApiUrl ?? "";
				sharedToken = Token ?? "";
			}
		}

		private void AttachExecutions()
		{
			lock (hookGate)
			{
				if (listening)
					return;
				listening = true;
				if (listeners == 0)
				{
					foreach (Account account in Account.All)
					{
						account.ExecutionUpdate -= OnExecutionUpdate;
						account.ExecutionUpdate += OnExecutionUpdate;
					}
				}
				listeners++;
				if (!orderRunning)
				{
					orderRunning = true;
					orderThread = new Thread(OrderLoop);
					orderThread.IsBackground = true;
					orderThread.Name = "LabExportOrders";
					orderThread.Start();
				}
			}
		}

		private void DetachExecutions()
		{
			lock (hookGate)
			{
				if (!listening)
					return;
				listening = false;
				listeners = Math.Max(0, listeners - 1);
				if (listeners == 0)
				{
					foreach (Account account in Account.All)
						account.ExecutionUpdate -= OnExecutionUpdate;
				}
			}
		}

		private static void OnExecutionUpdate(object sender, ExecutionEventArgs args)
		{
			try
			{
				if (args == null || args.Execution == null || args.Operation != Operation.Add)
					return;
				Execution fill = args.Execution;
				if (fill.Instrument == null || fill.Instrument.MasterInstrument == null)
					return;
				string symbol = fill.Instrument.MasterInstrument.Name;
				if (symbol != "MNQ" && symbol != "NQ")
					return;
				string side = SideOf(fill);
				if (side == null || string.IsNullOrWhiteSpace(fill.ExecutionId))
					return;

				string key = (fill.Account != null ? fill.Account.Name : "cuenta") + "|" + symbol;
				lock (orderGate)
				{
					OpenOrder open;
					openOrders.TryGetValue(key, out open);
					if (open == null || open.Side == side)
					{
						if (open == null)
						{
							open = new OpenOrder();
							open.ExternalId = fill.ExecutionId;
							open.Side = side;
							open.Symbol = symbol;
							open.Venue = VenueOf(fill);
							open.OpenedAt = fill.Time;
							open.OrderType = OrderKind(fill);
							open.OrderName = fill.Order != null ? fill.Order.Name : null;
							open.LimitPrice = LimitOf(fill);
							openOrders[key] = open;
						}
						double nextQty = open.Quantity + fill.Quantity;
						open.EntryPrice = nextQty <= 0 ? fill.Price : ((open.EntryPrice * open.Quantity) + (fill.Price * fill.Quantity)) / nextQty;
						open.Quantity = nextQty;
						open.Commission += fill.Commission;
						Enqueue(open, 0, null, null);
						return;
					}

					double closing = Math.Min(open.Quantity, fill.Quantity);
					double pointValue = symbol == "MNQ" ? 2d : 20d;
					double points = open.Side == "BUY" ? fill.Price - open.EntryPrice : open.EntryPrice - fill.Price;
					double entryFee = open.Quantity <= 0 ? 0 : open.Commission * (closing / open.Quantity);
					double pnl = (points * pointValue * closing) - entryFee - fill.Commission;
					if (closing + 0.0000001 < open.Quantity)
					{
						var slice = new OpenOrder();
						slice.ExternalId = open.ExternalId + ":" + fill.ExecutionId;
						slice.Side = open.Side;
						slice.Symbol = open.Symbol;
						slice.Venue = open.Venue;
						slice.Quantity = closing;
						slice.EntryPrice = open.EntryPrice;
						slice.Commission = entryFee + fill.Commission;
						slice.OpenedAt = open.OpenedAt;
						slice.OrderType = open.OrderType;
						slice.OrderName = open.OrderName;
						slice.LimitPrice = open.LimitPrice;
						Enqueue(slice, closing, fill.Price, pnl, OrderKind(fill), fill.Time);
						open.Quantity -= closing;
						open.Commission = Math.Max(0, open.Commission - entryFee);
						Enqueue(open, 0, null, null);
					}
					else
					{
						open.Commission = entryFee + fill.Commission;
						Enqueue(open, closing, fill.Price, pnl, OrderKind(fill), fill.Time);
						openOrders.Remove(key);
					}
					double leftover = fill.Quantity - closing;
					if (leftover > 0.0000001)
					{
						var flipped = new OpenOrder();
						flipped.ExternalId = fill.ExecutionId;
						flipped.Side = side;
						flipped.Symbol = symbol;
						flipped.Venue = VenueOf(fill);
						flipped.Quantity = leftover;
						flipped.EntryPrice = fill.Price;
						flipped.Commission = 0;
						flipped.OpenedAt = fill.Time;
						flipped.OrderType = OrderKind(fill);
						flipped.OrderName = fill.Order != null ? fill.Order.Name : null;
						flipped.LimitPrice = LimitOf(fill);
						openOrders[key] = flipped;
						Enqueue(flipped, 0, null, null);
					}
				}
			}
			catch (Exception ex)
			{
				NinjaTrader.Code.Output.Process("LabExport orden: " + ex.Message, PrintTo.OutputTab1);
			}
		}

		private static void Enqueue(OpenOrder open, double closedQty, double? exitPrice, double? pnl, string exitOrderType = null, DateTime? closedAt = null)
		{
			bool closed = exitPrice.HasValue;
			string key = "nt8-order|" + open.ExternalId + "|" + (closed ? "closed" : "open") + "|" + Num(closed ? closedQty : open.Quantity) + "|" + (pnl.HasValue ? Num(pnl.Value) : "na");
			var json = new StringBuilder();
			json.Append("{\"idempotencyKey\":").Append(Js(key));
			json.Append(",\"source\":\"ninja-lab-export\",\"synthetic\":false,\"venue\":").Append(Js(open.Venue));
			json.Append(",\"executions\":[{");
			json.Append("\"externalId\":").Append(Js(open.ExternalId));
			json.Append(",\"symbol\":").Append(Js(open.Symbol));
			json.Append(",\"side\":").Append(Js(open.Side));
			json.Append(",\"venue\":").Append(Js(open.Venue));
			json.Append(",\"quantity\":").Append(Js(Num(closed ? closedQty : open.Quantity)));
			json.Append(",\"entryPrice\":").Append(Js(Num(open.EntryPrice)));
			json.Append(",\"exitPrice\":").Append(exitPrice.HasValue ? Js(Num(exitPrice.Value)) : "null");
			json.Append(",\"realizedPnl\":").Append(pnl.HasValue ? Js(pnl.Value.ToString("0.00", CultureInfo.InvariantCulture)) : "null");
			json.Append(",\"commission\":").Append(Js(open.Commission.ToString("0.00", CultureInfo.InvariantCulture)));
			json.Append(",\"orderType\":").Append(Js(open.OrderType));
			json.Append(",\"exitOrderType\":").Append(Js(exitOrderType));
			json.Append(",\"orderName\":").Append(Js(string.IsNullOrWhiteSpace(open.OrderName) ? null : open.OrderName));
			json.Append(",\"limitPrice\":").Append(open.LimitPrice > 0 ? Num(open.LimitPrice) : "null");
			json.Append(",\"openedAt\":").Append(Js(Stamp(open.OpenedAt)));
			json.Append(",\"closedAt\":").Append(closed ? Js(Stamp(closedAt ?? DateTime.UtcNow)) : "null");
			json.Append(",\"note\":").Append(Js("Orden ejecutada en NinjaTrader. Marca qué regla se cumplió y cuál se violó."));
			json.Append("}]}");
			orderBodies.Enqueue(json.ToString());
			Monitor.Pulse(orderGate);
		}

		private static void OrderLoop()
		{
			while (orderRunning || OrderCount() > 0)
			{
				string body = null;
				string url;
				string token;
				lock (orderGate)
				{
					while (orderBodies.Count == 0 && orderRunning)
						Monitor.Wait(orderGate, 1000);
					if (orderBodies.Count > 0)
						body = orderBodies.Dequeue();
					url = sharedUrl;
					token = sharedToken;
				}
				if (body == null)
					continue;
				if (!PostOrder(url, token, body))
				{
					lock (orderGate)
						orderBodies.Enqueue(body);
					Thread.Sleep(2000);
				}
			}
		}

		private static int OrderCount()
		{
			lock (orderGate)
				return orderBodies.Count;
		}

		private static bool PostOrder(string apiUrl, string token, string body)
		{
			if (string.IsNullOrWhiteSpace(apiUrl) || string.IsNullOrWhiteSpace(token))
				return false;
			try
			{
				var request = (HttpWebRequest)WebRequest.Create(apiUrl.TrimEnd('/') + "/journal/executions/import");
				request.Method = "POST";
				request.ContentType = "application/json";
				request.Headers.Add("x-ingest-token", token.Trim());
				request.Timeout = 4000;
				byte[] bytes = Encoding.UTF8.GetBytes(body);
				request.ContentLength = bytes.Length;
				using (var stream = request.GetRequestStream())
					stream.Write(bytes, 0, bytes.Length);
				using (var response = (HttpWebResponse)request.GetResponse())
					return (int)response.StatusCode >= 200 && (int)response.StatusCode < 300;
			}
			catch (WebException ex)
			{
				var http = ex.Response as HttpWebResponse;
				if (http != null && (int)http.StatusCode == 409)
					return true;
				return false;
			}
			catch
			{
				return false;
			}
		}

		private static string OrderKind(Execution fill)
		{
			if (fill.Order == null)
				return null;
			if (fill.Order.OrderType == OrderType.Market)
				return "MARKET";
			if (fill.Order.OrderType == OrderType.Limit)
				return "LIMIT";
			if (fill.Order.OrderType == OrderType.StopMarket)
				return "STOP";
			if (fill.Order.OrderType == OrderType.StopLimit)
				return "STOP_LIMIT";
			if (fill.Order.OrderType == OrderType.MIT)
				return "MIT";
			return null;
		}

		private static double LimitOf(Execution fill)
		{
			if (fill.Order == null)
				return 0;
			if (fill.Order.OrderType != OrderType.Limit && fill.Order.OrderType != OrderType.StopLimit)
				return 0;
			return fill.Order.LimitPrice > 0 ? fill.Order.LimitPrice : 0;
		}

		private static string SideOf(Execution fill)
		{
			if (fill.Order == null)
				return null;
			if (fill.Order.OrderAction == OrderAction.Buy || fill.Order.OrderAction == OrderAction.BuyToCover)
				return "BUY";
			if (fill.Order.OrderAction == OrderAction.Sell || fill.Order.OrderAction == OrderAction.SellShort)
				return "SELL";
			return null;
		}

		private static string VenueOf(Execution fill)
		{
			try
			{
				if (fill.Account != null && fill.Account.Connection != null && fill.Account.Connection.Options != null)
				{
					string provider = fill.Account.Connection.Options.Provider.ToString();
					if (provider == "Simulator")
						return "SIM";
					if (provider == "Playback")
						return "REPLAY";
				}
			}
			catch
			{
			}
			return "LIVE";
		}

		private static string Stamp(DateTime value)
		{
			DateTime utc = value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime();
			return utc.ToString("yyyy-MM-ddTHH:mm:ss.fffZ", CultureInfo.InvariantCulture);
		}

		private bool listening;
		private static int listeners;
		private static readonly object hookGate = new object();
		private static readonly object orderGate = new object();
		private static readonly Dictionary<string, OpenOrder> openOrders = new Dictionary<string, OpenOrder>();
		private static readonly Queue<string> orderBodies = new Queue<string>();
		private static Thread orderThread;
		private static bool orderRunning;
		private static string sharedUrl = "";
		private static string sharedToken = "";

		private class OpenOrder
		{
			public string ExternalId;
			public string Side;
			public string Symbol;
			public string Venue;
			public double Quantity;
			public double EntryPrice;
			public double Commission;
			public DateTime OpenedAt;
			public string OrderType;
			public string OrderName;
			public double LimitPrice;
		}

		#region Properties
		[Display(Name = "URL del laboratorio", GroupName = "Laboratorio", Order = 1)]
		public string ApiUrl { get; set; }

		[Display(Name = "Token", GroupName = "Laboratorio", Order = 2)]
		[PasswordPropertyText(true)]
		public string Token { get; set; }

		[Display(Name = "Velas históricas", GroupName = "Laboratorio", Order = 3)]
		[Range(1, 5000)]
		public int MaxHistoricalBars { get; set; }

		[Display(Name = "Incluir indicadores instalados", GroupName = "Laboratorio", Order = 4)]
		public bool IncludeIndicators { get; set; }

		[Display(Name = "Periodo EMA rápida", GroupName = "Laboratorio", Order = 5)]
		[Range(1, 400)]
		public int FastPeriod { get; set; }

		[Display(Name = "Periodo EMA lenta", GroupName = "Laboratorio", Order = 6)]
		[Range(1, 400)]
		public int SlowPeriod { get; set; }

		[Display(Name = "Origen AUTO LIVE HISTORICAL REPLAY SIMULATION", GroupName = "Laboratorio", Order = 7)]
		public string OriginMode { get; set; }
		#endregion
	}
}
