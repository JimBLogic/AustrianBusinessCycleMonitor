// The public ABCM archive never receives write requests, even on manual dispatch.
export function allowsRefresh(origin, readOnly) {
  return origin === 'http://127.0.0.1:8793' && readOnly !== '1';
}
