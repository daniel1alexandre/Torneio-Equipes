// Junta alterações feitas ao mesmo tempo em aparelhos diferentes (mescla de três vias).
// base = última versão em comum, local = este aparelho, remote = servidor.

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isIdList = (v) => Array.isArray(v) && v.every((item) => isObject(item) && item.id !== undefined);

export const isEqual = (a, b) => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => isEqual(v, b[i]));
  if (isObject(a) && isObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every((k) => isEqual(a[k], b[k]));
  }
  return false;
};

/** Quem mudou vence; se os dois mudaram o mesmo campo, vale o deste aparelho (administrador). */
export const merge3 = (base, local, remote) => {
  if (isEqual(local, remote) || isEqual(local, base)) return remote;
  if (isEqual(remote, base)) return local;

  if (isIdList(local) && isIdList(remote)) {
    const byId = (list) => new Map((isIdList(list) ? list : []).map((item) => [item.id, item]));
    const [b, l, r] = [byId(base), byId(local), byId(remote)];
    const kept = local
      // apagado no servidor e sem mudança aqui: continua apagado
      .filter((item) => r.has(item.id) || !b.has(item.id) || !isEqual(item, b.get(item.id)))
      .map((item) => (r.has(item.id) ? merge3(b.get(item.id), item, r.get(item.id)) : item));
    const added = remote.filter((item) => !l.has(item.id) && !b.has(item.id));
    return [...kept, ...added];
  }

  if (isObject(local) && isObject(remote)) {
    const result = {};
    new Set([...Object.keys(remote), ...Object.keys(local)]).forEach((k) => {
      const value = merge3(isObject(base) ? base[k] : undefined, local[k], remote[k]);
      if (value !== undefined) result[k] = value;
    });
    return result;
  }

  return local;
};
