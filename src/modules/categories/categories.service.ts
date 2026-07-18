import { prisma } from '../../config/db';

export const categoriesService = {
  async list() {
    return prisma.category.findMany({ orderBy: { name: 'asc' } });
  },
};
