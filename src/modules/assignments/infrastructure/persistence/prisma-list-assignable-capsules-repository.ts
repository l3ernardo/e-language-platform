import { prisma } from "@/lib/prisma";
import type {
  AssignableCapsuleSnapshot,
  ListAssignableCapsulesRepository,
} from "@/modules/assignments/application/ports/list-assignable-capsules-repository";

export class PrismaListAssignableCapsulesRepository implements ListAssignableCapsulesRepository {
  findTeacherCapsules(teacherId: string): Promise<AssignableCapsuleSnapshot[]> {
    return prisma.learningCapsule.findMany({
      where: {
        ownerType: "TEACHER",
        ownerId: teacherId,
      },
      select: {
        id: true,
        status: true,
        revision: true,
        versions: {
          orderBy: {
            versionNumber: "desc",
          },
          select: {
            id: true,
            versionNumber: true,
            status: true,
            title: true,
            metadata: true,
            resources: {
              select: {
                id: true,
                capsuleVersionId: true,
                type: true,
                source: true,
                text: true,
                url: true,
                assetId: true,
                asset: {
                  select: { id: true, ownerType: true, ownerId: true, status: true, resourceType: true, contentType: true, storageProvider: true },
                },
              },
              orderBy: {
                position: "asc",
              },
            },
          },
        },
      },
      orderBy: [
        { updatedAt: "desc" },
        { id: "asc" },
      ],
    });
  }
}
