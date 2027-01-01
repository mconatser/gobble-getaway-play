// This build's files are gone, and the page asking for them is one the browser kept. Fetch today's. (tools/export_web.sh)
(function () {
	var q = new URLSearchParams(location.search);
	q.set('v', String(Date.now()));
	location.replace(location.pathname + '?' + q.toString());
}());
