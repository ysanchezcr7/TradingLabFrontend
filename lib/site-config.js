export const navGroups = [
  {
    id: "dia",
    label: "Día",
    items: [
      { label: "Inicio", href: "/" },
      { label: "Bitácora", href: "/bitacora" },
      { label: "Órdenes", href: "/ordenes" },
      { label: "Mercado", href: "/mercado" },
      { label: "Estadísticas", href: "/estadisticas" },
      { label: "Noticias", href: "/noticias" },
    ],
  },
  {
    id: "cuenta",
    label: "Cuenta",
    items: [
      { label: "Herramientas", href: "/catalogo" },
      { label: "Perfil", href: "/perfil" },
      { label: "Conexión", href: "/conexion" },
    ],
  },
];

export const siteConfig = {
  name: "Trading Lab",
  subtitle: "MNQ · sin órdenes",
  metadata: {
    title: "Trading Lab",
    description: "Documentación y validación de la estrategia de scalping MNQ. No envía órdenes.",
  },
  nav: navGroups.flatMap((group) => group.items),
};
