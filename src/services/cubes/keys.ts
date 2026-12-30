/**
 * Chaves fixas dos protocolos, iguais em todos os cubos da marca. Sem a chave, a marca não é oferecida no seletor.
 * QiYi: publicada em codeberg.org/Flying-Toast/qiyi_smartcube_protocol.
 */
export const KEYS: { qiyi: number[] | null; moyu: { key: number[]; iv: number[] } | null } = { qiyi: [87, 177, 249, 171, 205, 90, 232, 167, 156, 185, 140, 231, 87, 140, 81, 8], moyu: null };
