# FoodAdmin: productos, categorías y países

Frontend en HTML, CSS y JavaScript puro. Consume la API real ubicada por defecto en `http://localhost:3001/api`.

## Cómo abrirlo

1. Inicia la API desde su carpeta con `npm run dev`.
2. Abre esta carpeta en VS Code.
3. Abre `index.html` con Live Server (recomendado).
4. Inicia sesión con una cuenta administradora creada para tu base de pruebas.

Si la API está en otra dirección, cambia `API_URL` al inicio de `app.js`.

## Qué implementa

- CRUD de productos, categorías y países: crear, consultar detalle, editar y eliminar.
- Registro de clientes mediante `POST /api/auth/register`; la API asigna el rol `cliente`.
- Login con Fetch; token guardado solo durante la sesión del navegador (`sessionStorage`).
- Operaciones CRUD con Axios y el token en el encabezado `Authorization`.
- Listas de países y categorías cargadas con Fetch y `Promise.all()` para llenar selects.
- Alerta clara cuando la API responde `409` al intentar borrar un país o categoría con productos relacionados.
- Tablas, indicadores y selects actualizados sin recargar la página.

Los campos de los formularios corresponden al modelo de la API:

- Categoría: `name`, `description`, `image`.
- País: `name`, `code`, `flag`, `image`.
- Producto: `name`, `price`, `country`, `category`, `description`, `image`, `available`.
- Cliente: `name`, `email`, `password`, `phone`.

La contraseña del cliente se envía al endpoint de registro, pero no se guarda en el navegador.

## Nota sobre permisos

La API del proyecto define las escrituras como operaciones de administrador. Si el servidor devuelve `401` o `403`, revisa el login y los permisos configurados en el backend. La interfaz muestra el mensaje de error recibido de la API.
