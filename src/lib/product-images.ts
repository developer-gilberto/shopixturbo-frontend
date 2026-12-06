import 'server-only';

/**
 * Busca no catálogo interno a imagem de cada produto ranqueado.
 * Falhas individuais são ignoradas para não derrubar a página.
 */
export async function fetchProductImageMap(params: {
  shopId: string;
  token: string | undefined;
  itemIds: readonly number[];
}): Promise<Map<string, string>> {
  const { shopId, token, itemIds } = params;
  const productImageByItemId = new Map<string, string>();

  if (itemIds.length === 0) {
    return productImageByItemId;
  }

  const imageResults = await Promise.allSettled(
    itemIds.map((itemId) =>
      fetch(
        `${process.env.BACKEND_URL}/products/${shopId}?product_id=${encodeURIComponent(String(itemId))}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        },
      ).then(async (response) => {
        if (!response.ok) return null;

        const data = (await response.json()) as unknown;
        const candidate = Array.isArray(data)
          ? data[0]
          : typeof data === 'object' && data !== null
            ? ((data as Record<string, unknown>).product ?? data)
            : null;

        if (typeof candidate !== 'object' || candidate === null) {
          return null;
        }

        const imageUrl = (candidate as { image_url?: unknown }).image_url;
        return {
          itemId: String(itemId),
          imageUrl:
            typeof imageUrl === 'string' && imageUrl !== '' ? imageUrl : null,
        };
      }),
    ),
  );

  for (const result of imageResults) {
    if (
      result.status === 'fulfilled' &&
      result.value?.imageUrl &&
      !productImageByItemId.has(result.value.itemId)
    ) {
      productImageByItemId.set(result.value.itemId, result.value.imageUrl);
    }
  }

  return productImageByItemId;
}
