The [attribute of the browser](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog#closedby): `any` closes the dialog by a click outside as well, and `none` keeps it open on `Esc`.

Safari knows it from 27.3 on. Before that, a click outside does nothing there, and `Esc` always closes. So give the dialog a button that closes it.
