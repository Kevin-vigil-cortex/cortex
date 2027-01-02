// Every course is open today. The closed-course machinery (Under construction page, reviewer grants, the
// download list) stays, so its tests close some courses on purpose: this returns the source of
// academy.js with `available: false` for the named tracks.
const CLOSED = ['socrates', 'anatomy', 'reference'];

function closeCourses(source, ids = CLOSED) {
  for (const id of ids) {
    const pattern = new RegExp(`(\\bid: '${id}',(?:(?!\\bid: ').)*?\\bavailable: )(?:true|false)`, 's');
    if (!pattern.test(source)) throw new Error(`academy.js has no track ${id} to close`);
    source = source.replace(pattern, '$1false');
  }
  return source;
}

// Serves the closed catalog to a Playwright page or context.
async function routeClosedCourses(target, source, ids = CLOSED) {
  const body = closeCourses(source, ids);
  await target.route(/\/academy\.js(?:\?|$)/, route => route.fulfill({ contentType: 'text/javascript', body }));
}

module.exports = { CLOSED, closeCourses, routeClosedCourses };
