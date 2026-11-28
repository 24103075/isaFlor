
import api from './api';

// Subir una imagen asociada a un producto
export const subirImagen = async (idProducto, archivo, descripcion = '') => {
  const formData = new FormData();

  formData.append('archivo', archivo);

  if (descripcion.trim()) {
    formData.append('descripcion', descripcion.trim());
  }

  const respuesta = await api.post(
    `/api/v1/imagenes/subir/${idProducto}`,
    formData
  );

  return respuesta.data;
};
