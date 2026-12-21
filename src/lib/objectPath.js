// Read/write nested object values by dot-path (e.g. "contact.phone").

export const getPath = (obj, path) =>
  path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj)

export const setPath = (obj, path, value) => {
  const keys = path.split(".")
  const next = { ...(obj ?? {}) }
  let cur = next
  for (let i = 0; i < keys.length - 1; i++) {
    cur[keys[i]] = { ...(cur[keys[i]] ?? {}) }
    cur = cur[keys[i]]
  }
  cur[keys[keys.length - 1]] = value
  return next
}
