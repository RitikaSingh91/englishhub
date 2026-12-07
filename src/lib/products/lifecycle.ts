import { AdminRole, ProductStatus } from '@prisma/client';

export type ProductLifecycleAction =
  | 'publish'
  | 'unpublish'
  | 'archive'
  | 'restore';

export interface ProductLifecycleState {
  status: ProductStatus;
  archivedFromStatus: ProductStatus | null;
}

export function areBundleComponentsPublished(
  statuses: ProductStatus[]
): boolean {
  return statuses.length > 0 && statuses.every(
    (status) => status === ProductStatus.PUBLISHED
  );
}

export function canManageProductLifecycle(role: AdminRole): boolean {
  return role === AdminRole.SUPER_ADMIN || role === AdminRole.STORE_MANAGER;
}

export function transitionProductStatus(
  current: ProductLifecycleState,
  action: ProductLifecycleAction
): ProductLifecycleState | null {
  switch (action) {
    case 'publish':
      return current.status === ProductStatus.DRAFT ||
        current.status === ProductStatus.ARCHIVED
        ? { status: ProductStatus.PUBLISHED, archivedFromStatus: null }
        : null;
    case 'unpublish':
      return current.status === ProductStatus.PUBLISHED
        ? { status: ProductStatus.DRAFT, archivedFromStatus: null }
        : null;
    case 'archive':
      return current.status === ProductStatus.DRAFT ||
        current.status === ProductStatus.PUBLISHED
        ? { status: ProductStatus.ARCHIVED, archivedFromStatus: current.status }
        : null;
    case 'restore':
      return current.status === ProductStatus.ARCHIVED
        ? {
            status:
              current.archivedFromStatus === ProductStatus.PUBLISHED
                ? ProductStatus.PUBLISHED
                : ProductStatus.DRAFT,
            archivedFromStatus: null,
          }
        : null;
  }
}
