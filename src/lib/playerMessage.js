// What to tell a player about a failed RPC. Messages the database raises on
// purpose (RAISE EXCEPTION, code P0001) are written for players, e.g. "That name
// is taken in this room". Anything else (network, permissions, constraints) is
// not, so it gets the fallback and the details stay in the console.
// It lives apart from the client so the site pages can use it without loading the
// client (see deferred.js).
export function playerMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.code === 'P0001' && error.message ? error.message : fallback
}
