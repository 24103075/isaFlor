
import api from './api';


// NORMALIZAR ESTADO DE OFERTA

const normalizarEstadoOferta = (valor) => {

  if (typeof valor === 'boolean') {
    return valor;
  }

  if (typeof valor === 'number') {
    return valor === 1;
  }

  if (typeof valor === 'string') {
    const normalizado = valor.trim().toLowerCase();
    return normalizado === 'true' || normalizado === '1';
  }

  return false;

};


// NORMALIZAR PRECIO DE OFERTA

const normalizarPrecioOferta = (valor) => {

  if (
    valor == null ||
    (typeof valor === 'string' && valor.trim() === '')
  ) {
    return null;
  }

  const precio = Number(valor);

  return Number.isFinite(precio) ? precio : null;

};


// NORMALIZAR PESOS OPCIONALES

const normalizarPeso = (valor) => {

  if (
    valor == null ||
    (typeof valor === 'string' && valor.trim() === '')
  ) {
    return null;
  }

  const peso = Number(valor);

  if (!Number.isFinite(peso) || peso <= 0) {
    throw new Error('El peso debe ser mayor a cero.');
  }

  return peso;

};


// ADAPTAR PRODUCTOS DEL BACKEND AL FRONTEND

const adaptarProducto = (producto) => {

  // Obtener los precios del backend
  const precioOriginal = Number(producto.precioProducto);
  const precioOferta = normalizarPrecioOferta(producto.precioOferta);
  const enOferta = normalizarEstadoOferta(producto.enOferta);

  // Comprobar que la oferta sea válida
  const ofertaValida =
    enOferta &&
    precioOferta !== null &&
    Number.isFinite(precioOferta) &&
    Number.isFinite(precioOriginal) &&
    precioOferta > 0 &&
    precioOferta < precioOriginal;

  // Determinar el precio final
  const precioFinal = ofertaValida
    ? precioOferta
    : precioOriginal;

  // Calcular porcentaje de descuento
  const porcentajeDescuento = ofertaValida
    ? Math.round(
        ((precioOriginal - precioOferta) / precioOriginal) * 100
      )
    : 0;

  // Calcular ahorro por unidad
  const ahorro = ofertaValida
    ? precioOriginal - precioOferta
    : 0;

  // Normalizar imágenes
  const imagenes = Array.isArray(producto.imagenes)
    ? producto.imagenes
    : [];

  return {

    id: producto.idProducto,
    codigo: producto.codigoProducto,
    nombre: producto.nombreProducto,
    descripcion: producto.descripcion,

    // Información de precios y ofertas
    precio: precioFinal,
    precioOriginal: precioOriginal,
    precioOferta: enOferta ? precioOferta : null,
    enOferta: enOferta,
    porcentajeDescuento: porcentajeDescuento,
    ahorro: ahorro,

    // Información de inventario
    stock: producto.stockProducto,
    stockCritico: producto.stockCritico,

    // Información adicional
    peso: producto.pesoProducto,
    pesoVolumetrico: producto.pesoVolumetrico,
    idCategoria: producto.idCategoria,
    categoria: producto.nombreCategoria,

    // Información de imágenes
    imagenes: imagenes,

    imagen: imagenes.length > 0
      ? imagenes[0]
      : null

  };

};


// ADAPTAR DATOS DEL FRONTEND AL BACKEND

const adaptarProductoParaBackend = (producto) => {

  const enOferta = normalizarEstadoOferta(producto.enOferta);
  const precioOferta = normalizarPrecioOferta(producto.precioOferta);

  // Validar identificador de categoría
  const idCategoria = Number(producto.idCategoria);

  if (!Number.isInteger(idCategoria) || idCategoria <= 0) {

    throw new Error(
      'Debe seleccionar una categoría válida.'
    );

  }

  return {

    codigoProducto: producto.codigo.trim(),

    nombreProducto: producto.nombre.trim(),

    descripcion: producto.descripcion.trim(),

    // Enviar siempre el precio normal
    precioProducto: Number(producto.precioOriginal),

    stockProducto: Number(producto.stock),

    stockCritico: Number(producto.stockCritico),

    // Los pesos son opcionales en el backend
    pesoProducto: normalizarPeso(producto.peso),

    pesoVolumetrico: normalizarPeso(producto.pesoVolumetrico),

    idCategoria: idCategoria,

    enOferta: enOferta,

    precioOferta: enOferta ? precioOferta : null

  };

};


// OBTENER TODOS LOS PRODUCTOS

export const obtenerProductos = async () => {

  const respuesta = await api.get('/api/v1/productos');

  // Si no existen productos registrados
  if (respuesta.status === 204) {
    return [];
  }

  // Verificar formato de respuesta
  if (!Array.isArray(respuesta.data)) {

    throw new Error(
      'La respuesta de productos no es válida.'
    );

  }

  return respuesta.data.map(adaptarProducto);

};


// OBTENER PRODUCTO POR ID

export const obtenerProductoPorId = async (id) => {

  const respuesta = await api.get(
    `/api/v1/productos/${id}`
  );

  return adaptarProducto(respuesta.data);

};


// OBTENER PRODUCTOS EN OFERTA

export const obtenerProductosEnOferta = async () => {

  const productos = await obtenerProductos();

  return productos.filter(
    producto => producto.enOferta
  );

};


// CREAR PRODUCTO

export const crearProducto = async (producto) => {

  // Separar el identificador de categoría
  // del resto de los datos adaptados
  const { idCategoria, ...datosAdaptados } =
    adaptarProductoParaBackend(producto);

  const datosProducto = {

    ...datosAdaptados,

    // El endpoint POST recibe una entidad Producto.
    // Por lo tanto, espera la categoría como objeto.
    categoria: {
      idCategoria: idCategoria
    },

    // Crear inicialmente sin oferta
    enOferta: false,
    precioOferta: null

  };

  const respuesta = await api.post(
    '/api/v1/productos',
    datosProducto
  );

  return adaptarProducto(respuesta.data);

};


// ACTUALIZAR PRODUCTO

export const actualizarProducto = async (id, producto) => {

  // El endpoint PUT recibe ProductoDTO.
  // Por lo tanto, utiliza idCategoria directamente.
  const datosProducto =
    adaptarProductoParaBackend(producto);

  const respuesta = await api.put(
    `/api/v1/productos/${id}`,
    datosProducto
  );

  return adaptarProducto(respuesta.data);

};


// ELIMINAR PRODUCTO

export const eliminarProducto = async (id) => {

  const respuesta = await api.delete(
    `/api/v1/productos/${id}`
  );

  return respuesta.data;

};


// ACTIVAR, MODIFICAR O DESACTIVAR OFERTA

export const actualizarOferta = async (
  id,
  enOferta,
  precioOferta = null
) => {

  // Validar estado de la oferta
  if (typeof enOferta !== 'boolean') {

    throw new Error(
      'El estado de la oferta debe ser verdadero o falso.'
    );

  }

  const precio = enOferta
    ? Number(precioOferta)
    : null;

  // Validar precio de oferta
  if (
    enOferta &&
    (
      precioOferta === null ||
      !Number.isFinite(precio) ||
      precio <= 0
    )
  ) {

    throw new Error(
      'El precio de oferta debe ser mayor a cero.'
    );

  }

  // Construir datos solicitados por OfertaDTO
  const datosOferta = {

    enOferta: enOferta,

    precioOferta: precio

  };

  // Enviar solicitud PATCH al backend
  const respuesta = await api.patch(
    `/api/v1/productos/${id}/oferta`,
    datosOferta
  );

  return adaptarProducto(respuesta.data);

};
