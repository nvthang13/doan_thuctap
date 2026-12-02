import prisma from '../config/prisma';
import { AmenityInput } from '../validators/amenity.validator';

// Danh sách tiện nghi ngắn (vài chục dòng) nên trả hết, không phân trang
const getAllAmenities = async () => prisma.amenity.findMany({ orderBy: { name: 'asc' } });

// Trùng tên => Prisma ném P2002 => errorHandler trả 409
const createAmenity = async (input: AmenityInput) => prisma.amenity.create({ data: input });

// Không thấy id => Prisma ném P2025 => errorHandler trả 404
const updateAmenity = async (id: number, input: AmenityInput) =>
  prisma.amenity.update({ where: { id }, data: input });

// Xóa tiện nghi chỉ gỡ nó khỏi các loại phòng, không xóa loại phòng
const deleteAmenity = async (id: number) => prisma.amenity.delete({ where: { id } });

export { getAllAmenities, createAmenity, updateAmenity, deleteAmenity };
