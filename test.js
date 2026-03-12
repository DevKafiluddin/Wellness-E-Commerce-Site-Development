(function() {
    const l = document.createElement("link").relList;
    if (l && l.supports && l.supports("modulepreload"))
        return;
    for (const f of document.querySelectorAll('link[rel="modulepreload"]'))
        u(f);
    new MutationObserver(f => {
        for (const d of f)
            if (d.type === "childList")
                for (const m of d.addedNodes)
                    m.tagName === "LINK" && m.rel === "modulepreload" && u(m)
    }
    ).observe(document, {
        childList: !0,
        subtree: !0
    });
    function r(f) {
        const d = {};
        return f.integrity && (d.integrity = f.integrity),
        f.referrerPolicy && (d.referrerPolicy = f.referrerPolicy),
        f.crossOrigin === "use-credentials" ? d.credentials = "include" : f.crossOrigin === "anonymous" ? d.credentials = "omit" : d.credentials = "same-origin",
        d
    }
    function u(f) {
        if (f.ep)
            return;
        f.ep = !0;
        const d = r(f);
        fetch(f.href, d)
    }
}
)();
const zs = [];
let yg = !0;
const vg = console.error;
function im(i) {
    zs.length > 5 || !yg || zs.push(i)
}
function bg(i) {
    zs.push({
        type: "runtime",
        args: i
    })
}
function wg(i) {
    i.preventDefault()
}
function Vx(i) {
    try {
        const l = i.find(r => r instanceof Error);
        if (l && l.stack)
            im({
                type: "console.error",
                args: l
            });
        else if (i.length > 0) {
            const r = i.map(f => typeof f == "object" ? JSON.stringify(f) : String(f)).join(" ")
              , u = new Error(r);
            im({
                type: "console.error",
                args: u
            })
        }
    } catch (l) {
        console.warn(l)
    }
}
window.addEventListener("error", bg);
window.addEventListener("unhandledrejection", wg);
console.error = function(...l) {
    Vx(l),
    vg.apply(this, l)
}
;
function Qx() {
    return window.removeEventListener("error", bg),
    window.removeEventListener("unhandledrejection", wg),
    console.error = vg,
    yg = !1,
    zs
}
const Xx = 1e3
  , sm = Symbol("postMessageResponseTimeout");
let Es = 0;
const cu = "*";
class $a {
    client;
    baseTimeout;
    waitRes = new Map;
    removeListeners = new Set;
    clear;
    constructor(l, r) {
        this.client = l,
        this.baseTimeout = r?.timeout || Xx;
        const u = this.emitResponse.bind(this);
        this.clear = () => {
            window.removeEventListener("message", u)
        }
        ,
        window.addEventListener("message", u)
    }
    destroy() {
        this.clear(),
        this.removeListeners.forEach(l => l())
    }
    isTimeout(l) {
        return l === sm
    }
    post(l, r, u) {
        Es++;
        const {timeout: f, origin: d=cu} = u || {};
        return this.client.postMessage({
            data: r,
            id: Es,
            type: l
        }, d),
        new Promise(m => {
            this.waitRes.set(Es, h => {
                m(h)
            }
            ),
            setTimeout( () => {
                this.waitRes.delete(Es),
                m(sm)
            }
            , f || this.baseTimeout)
        }
        )
    }
    on(l, r, u) {
        const {once: f, origin: d=cu} = u || {}
          , m = async p => {
            const {id: x, type: b, data: y} = p.data;
            let S;
            b === l && (S = await r(y),
            console.log(l, f, S, y),
            (x && d === p.origin || d === cu) && p.source?.postMessage({
                fromType: l,
                id: x,
                data: S
            }, p.origin),
            f && h())
        }
        ;
        window.addEventListener("message", m);
        const h = () => {
            window.removeEventListener("message", m),
            this.removeListeners.delete(h)
        }
        ;
        return this.removeListeners.add(h),
        h
    }
    emitResponse(l) {
        const r = l.data
          , {id: u, data: f} = r
          , d = this.waitRes.get(u);
        d && d(f)
    }
}
class Zx {
    #e = new WeakMap;
    #n;
    #a;
    #t = !1;
    constructor() {
        this.#n = HTMLElement.prototype.addEventListener,
        this.#a = HTMLElement.prototype.removeEventListener
    }
    patch() {
        if (this.#t)
            return;
        const l = this;
        HTMLElement.prototype.addEventListener = function(r, u, f) {
            return l.#l(this, r, u),
            l.#n.call(this, r, u, f)
        }
        ,
        HTMLElement.prototype.removeEventListener = function(r, u, f) {
            return l.#i(this, r, u),
            l.#a.call(this, r, u, f)
        }
        ,
        this.#t = !0,
        console.log("[EventListenerRegistry] ✅ addEventListener patched")
    }
    unpatch() {
        this.#t && (HTMLElement.prototype.addEventListener = this.#n,
        HTMLElement.prototype.removeEventListener = this.#a,
        this.#t = !1,
        console.log("[EventListenerRegistry] ⚠️ addEventListener unpatched"))
    }
    #l(l, r, u) {
        let f = this.#e.get(l);
        f || (f = new Map,
        this.#e.set(l, f));
        let d = f.get(r);
        d || (d = new Set,
        f.set(r, d)),
        d.add(u)
    }
    #i(l, r, u) {
        const f = this.#e.get(l);
        if (!f)
            return;
        const d = f.get(r);
        d && (d.delete(u),
        d.size === 0 && f.delete(r))
    }
    hasListeners(l, r) {
        const u = this.#e.get(l);
        return !u || u.size === 0 ? !1 : r ? r.some(f => {
            const d = u.get(f);
            return d && d.size > 0
        }
        ) : !0
    }
    getEventTypes(l) {
        const r = this.#e.get(l);
        return r ? Array.from(r.keys()) : []
    }
    getListenerCount(l, r) {
        const u = this.#e.get(l);
        if (!u)
            return 0;
        const f = u.get(r);
        return f ? f.size : 0
    }
    getDebugInfo() {
        return {
            patched: this.#t,
            note: "WeakMap is used for automatic memory cleanup. Cannot enumerate elements."
        }
    }
    getElementDebugInfo(l) {
        const r = this.#e.get(l);
        return r ? {
            element: l,
            tag: l.tagName,
            className: l.className,
            hasListeners: !0,
            eventTypes: Array.from(r.keys()),
            totalListeners: Array.from(r.values()).reduce( (u, f) => u + f.size, 0)
        } : {
            element: l,
            hasListeners: !1,
            eventTypes: [],
            totalListeners: 0
        }
    }
}
const Ja = new Zx
  , Sg = ["click", "dblclick", "contextmenu", "mousedown", "mouseup", "mousemove", "mouseenter", "mouseleave", "mouseover", "mouseout", "touchstart", "touchmove", "touchend", "touchcancel", "pointerdown", "pointerup", "pointermove", "pointerenter", "pointerleave", "pointerover", "pointerout", "pointercancel"];
function Gu(i) {
    return Ja.hasListeners(i, Sg)
}
function jg(i) {
    return Ja.getEventTypes(i).filter(r => Sg.includes(r))
}
function Ng(i) {
    const l = jg(i)
      , r = {};
    return l.forEach(u => {
        r[u] = Ja.getListenerCount(i, u)
    }
    ),
    {
        hasEvents: l.length > 0,
        eventTypes: l,
        listeners: r
    }
}
function Kx(i) {
    return Ja.getElementDebugInfo(i)
}
function Eg(i=window) {
    Ja.patch(),
    i.__eventListenerRegistry__ = {
        hasListeners: Gu,
        getEventTypes: jg,
        getDetail: Ng,
        getDebugInfo: () => Ja.getDebugInfo(),
        getElementDebugInfo: Kx
    },
    console.log("[EnhancedEventDetector] ✅ Initialized and patched addEventListener")
}
typeof window < "u" && Eg(window);
const Yu = ["onClick", "onDoubleClick", "onContextMenu", "onMouseDown", "onMouseUp", "onPointerDown", "onPointerUp", "onTouchStart", "onTouchEnd", "onDragStart", "onDrop", "onChange", "onSubmit", "onKeyDown", "onKeyUp"];
function Vu(i) {
    const l = Object.keys(i).find(r => r.startsWith("__reactFiber$") || r.startsWith("__reactInternalInstance$"));
    return l ? i[l] : null
}
function Cg(i) {
    return !i || typeof i != "object" ? !1 : Yu.some(l => typeof i[l] == "function")
}
function Fx(i) {
    return !i || typeof i != "object" ? [] : Yu.filter(l => typeof i[l] == "function")
}
function _g(i) {
    let l = Vu(i);
    for (; l; ) {
        if (l.memoizedProps && Cg(l.memoizedProps))
            return !0;
        l = l.return || null
    }
    return !1
}
function Tg(i) {
    const l = {
        hasEvents: !1,
        events: []
    };
    let r = Vu(i);
    for (; r; ) {
        if (r.memoizedProps) {
            const u = Fx(r.memoizedProps);
            if (u.length > 0) {
                l.hasEvents = !0;
                const f = r.type?.displayName || r.type?.name || r.elementType?.name || "Unknown";
                l.events.push({
                    componentName: f,
                    eventNames: u,
                    props: r.memoizedProps
                })
            }
        }
        r = r.return || null
    }
    return l
}
function Ag(i) {
    const l = Vu(i);
    return !l || !l.memoizedProps ? !1 : Cg(l.memoizedProps)
}
function Og(i=window) {
    i.__reactEventDetector__ = {
        hasReactInteractionEvents: _g,
        getReactInteractionEventsDetail: Tg,
        hasReactInteractionEventsOnSelf: Ag,
        REACT_EVENT_PROPS: Yu
    },
    console.log("[ReactEventDetector] Injected to window.__reactEventDetector__")
}
typeof window < "u" && Og(window);
function Rg(i) {
    return i ? _g(i) || Gu(i) : !1
}
function Jx(i) {
    return i ? Ag(i) || Gu(i) : !1
}
function Qu(i) {
    const l = Tg(i)
      , r = Ng(i);
    return {
        hasEvents: l.hasEvents || r.hasEvents,
        react: l,
        native: r
    }
}
function Xu(i) {
    if (!i)
        return {
            error: "selector is required"
        };
    const l = document.querySelector(i);
    if (!l)
        return {
            error: "Element not found",
            selector: i
        };
    const r = Qu(l);
    return {
        selector: i,
        hasEvents: r.hasEvents
    }
}
function Lg(i, l) {
    if (typeof i != "number" || typeof l != "number")
        return {
            error: "x and y must be numbers"
        };
    const r = document.elementFromPoint(i, l);
    if (!r)
        return {
            error: "No element at point",
            x: i,
            y: l
        };
    const u = Qu(r);
    return {
        x: i,
        y: l,
        hasEvents: u.hasEvents
    }
}
function $x(i) {
    return i.map(l => ({
        element: l,
        hasEvents: Rg(l)
    }))
}
function Mg(i) {
    return i.map(l => ({
        selector: l,
        result: Xu(l)
    }))
}
const rm = "1.0.0";
function Wx() {
    window.__interactionDetector__ = {
        hasInteractionEvents: Rg,
        hasInteractionEventsOnSelf: Jx,
        getDetail: Qu,
        checkBySelector: Xu,
        checkByPoint: Lg,
        checkMultiple: $x,
        checkMultipleSelectors: Mg,
        version: rm
    },
    console.log(`[InteractionDetector] Global API initialized (v${rm})`)
}
function Ix() {
    const i = new $a(window.parent);
    i.on("checkInteraction", l => {
        const {selector: r, x: u, y: f} = l || {};
        return r ? Xu(r) : typeof u == "number" && typeof f == "number" ? Lg(u, f) : {
            error: "Invalid params: need selector or (x, y)"
        }
    }
    ),
    i.on("checkMultipleSelectors", l => {
        const {selectors: r} = l || {};
        return !r || !Array.isArray(r) ? {
            error: "selectors array is required"
        } : Mg(r)
    }
    ),
    console.log("[InteractionDetector] PostMessage listener initialized")
}
function Px() {
    Eg(),
    Og(),
    Wx(),
    Ix(),
    console.log("[Continue] Module fully initialized")
}
function ey(i) {
    return i && i.__esModule && Object.prototype.hasOwnProperty.call(i, "default") ? i.default : i
}
function ty(i) {
    if (Object.prototype.hasOwnProperty.call(i, "__esModule"))
        return i;
    var l = i.default;
    if (typeof l == "function") {
        var r = function u() {
            var f = !1;
            try {
                f = this instanceof u
            } catch {}
            return f ? Reflect.construct(l, arguments, this.constructor) : l.apply(this, arguments)
        };
        r.prototype = l.prototype
    } else
        r = {};
    return Object.defineProperty(r, "__esModule", {
        value: !0
    }),
    Object.keys(i).forEach(function(u) {
        var f = Object.getOwnPropertyDescriptor(i, u);
        Object.defineProperty(r, u, f.get ? f : {
            enumerable: !0,
            get: function() {
                return i[u]
            }
        })
    }),
    r
}
var Xl = {}, fu = {}, du = {}, hu = {}, om;
function ny() {
    if (om)
        return hu;
    om = 1;
    const i = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split("");
    return hu.encode = function(l) {
        if (0 <= l && l < i.length)
            return i[l];
        throw new TypeError("Must be between 0 and 63: " + l)
    }
    ,
    hu
}
var um;
function Dg() {
    if (um)
        return du;
    um = 1;
    const i = ny()
      , l = 5
      , r = 1 << l
      , u = r - 1
      , f = r;
    function d(m) {
        return m < 0 ? (-m << 1) + 1 : (m << 1) + 0
    }
    return du.encode = function(h) {
        let p = "", x, b = d(h);
        do
            x = b & u,
            b >>>= l,
            b > 0 && (x |= f),
            p += i.encode(x);
        while (b > 0);
        return p
    }
    ,
    du
}
var Ut = {};
const ay = {}
  , ly = Object.freeze(Object.defineProperty({
    __proto__: null,
    default: ay
}, Symbol.toStringTag, {
    value: "Module"
}))
  , iy = ty(ly);
var mu, cm;
function sy() {
    return cm || (cm = 1,
    mu = typeof URL == "function" ? URL : iy.URL),
    mu
}
var fm;
function ks() {
    if (fm)
        return Ut;
    fm = 1;
    const i = sy();
    function l(V, X, K) {
        if (X in V)
            return V[X];
        if (arguments.length === 3)
            return K;
        throw new Error('"' + X + '" is a required argument.')
    }
    Ut.getArg = l;
    const r = (function() {
        return !("__proto__"in Object.create(null))
    }
    )();
    function u(V) {
        return V
    }
    function f(V) {
        return m(V) ? "$" + V : V
    }
    Ut.toSetString = r ? u : f;
    function d(V) {
        return m(V) ? V.slice(1) : V
    }
    Ut.fromSetString = r ? u : d;
    function m(V) {
        if (!V)
            return !1;
        const X = V.length;
        if (X < 9 || V.charCodeAt(X - 1) !== 95 || V.charCodeAt(X - 2) !== 95 || V.charCodeAt(X - 3) !== 111 || V.charCodeAt(X - 4) !== 116 || V.charCodeAt(X - 5) !== 111 || V.charCodeAt(X - 6) !== 114 || V.charCodeAt(X - 7) !== 112 || V.charCodeAt(X - 8) !== 95 || V.charCodeAt(X - 9) !== 95)
            return !1;
        for (let K = X - 10; K >= 0; K--)
            if (V.charCodeAt(K) !== 36)
                return !1;
        return !0
    }
    function h(V, X) {
        return V === X ? 0 : V === null ? 1 : X === null ? -1 : V > X ? 1 : -1
    }
    function p(V, X) {
        let K = V.generatedLine - X.generatedLine;
        return K !== 0 || (K = V.generatedColumn - X.generatedColumn,
        K !== 0) || (K = h(V.source, X.source),
        K !== 0) || (K = V.originalLine - X.originalLine,
        K !== 0) || (K = V.originalColumn - X.originalColumn,
        K !== 0) ? K : h(V.name, X.name)
    }
    Ut.compareByGeneratedPositionsInflated = p;
    function x(V) {
        return JSON.parse(V.replace(/^\)]}'[^\n]*\n/, ""))
    }
    Ut.parseSourceMapInput = x;
    const b = "http:"
      , y = `${b}//host`;
    function S(V) {
        return X => {
            const K = M(X)
              , ne = T(X)
              , ue = new i(X,ne);
            V(ue);
            const fe = ue.toString();
            return K === "absolute" ? fe : K === "scheme-relative" ? fe.slice(b.length) : K === "path-absolute" ? fe.slice(y.length) : k(ne, fe)
        }
    }
    function w(V, X) {
        return new i(V,X).toString()
    }
    function j(V, X) {
        let K = 0;
        do {
            const ne = V + K++;
            if (X.indexOf(ne) === -1)
                return ne
        } while (!0)
    }
    function T(V) {
        const X = V.split("..").length - 1
          , K = j("p", V);
        let ne = `${y}/`;
        for (let ue = 0; ue < X; ue++)
            ne += `${K}/`;
        return ne
    }
    const N = /^[A-Za-z0-9\+\-\.]+:/;
    function M(V) {
        return V[0] === "/" ? V[1] === "/" ? "scheme-relative" : "path-absolute" : N.test(V) ? "absolute" : "path-relative"
    }
    function k(V, X) {
        typeof V == "string" && (V = new i(V)),
        typeof X == "string" && (X = new i(X));
        const K = X.pathname.split("/")
          , ne = V.pathname.split("/");
        for (ne.length > 0 && !ne[ne.length - 1] && ne.pop(); K.length > 0 && ne.length > 0 && K[0] === ne[0]; )
            K.shift(),
            ne.shift();
        return ne.map( () => "..").concat(K).join("/") + X.search + X.hash
    }
    const Y = S(V => {
        V.pathname = V.pathname.replace(/\/?$/, "/")
    }
    )
      , F = S(V => {
        V.href = new i(".",V.toString()).toString()
    }
    )
      , W = S(V => {}
    );
    Ut.normalize = W;
    function oe(V, X) {
        const K = M(X)
          , ne = M(V);
        if (V = Y(V),
        K === "absolute")
            return w(X, void 0);
        if (ne === "absolute")
            return w(X, V);
        if (K === "scheme-relative")
            return W(X);
        if (ne === "scheme-relative")
            return w(X, w(V, y)).slice(b.length);
        if (K === "path-absolute")
            return W(X);
        if (ne === "path-absolute")
            return w(X, w(V, y)).slice(y.length);
        const ue = T(X + V)
          , fe = w(X, w(V, ue));
        return k(ue, fe)
    }
    Ut.join = oe;
    function I(V, X) {
        const K = ye(V, X);
        return typeof K == "string" ? K : W(X)
    }
    Ut.relative = I;
    function ye(V, X) {
        if (M(V) !== M(X))
            return null;
        const ne = T(V + X)
          , ue = new i(V,ne)
          , fe = new i(X,ne);
        try {
            new i("",fe.toString())
        } catch {
            return null
        }
        return fe.protocol !== ue.protocol || fe.user !== ue.user || fe.password !== ue.password || fe.hostname !== ue.hostname || fe.port !== ue.port ? null : k(ue, fe)
    }
    function Ce(V, X, K) {
        V && M(X) === "path-absolute" && (X = X.replace(/^\//, ""));
        let ne = W(X || "");
        return V && (ne = oe(V, ne)),
        K && (ne = oe(F(K), ne)),
        ne
    }
    return Ut.computeSourceURL = Ce,
    Ut
}
var gu = {}, dm;
function zg() {
    if (dm)
        return gu;
    dm = 1;
    class i {
        constructor() {
            this._array = [],
            this._set = new Map
        }
        static fromArray(r, u) {
            const f = new i;
            for (let d = 0, m = r.length; d < m; d++)
                f.add(r[d], u);
            return f
        }
        size() {
            return this._set.size
        }
        add(r, u) {
            const f = this.has(r)
              , d = this._array.length;
            (!f || u) && this._array.push(r),
            f || this._set.set(r, d)
        }
        has(r) {
            return this._set.has(r)
        }
        indexOf(r) {
            const u = this._set.get(r);
            if (u >= 0)
                return u;
            throw new Error('"' + r + '" is not in the set.')
        }
        at(r) {
            if (r >= 0 && r < this._array.length)
                return this._array[r];
            throw new Error("No element indexed by " + r)
        }
        toArray() {
            return this._array.slice()
        }
    }
    return gu.ArraySet = i,
    gu
}
var pu = {}, hm;
function ry() {
    if (hm)
        return pu;
    hm = 1;
    const i = ks();
    function l(u, f) {
        const d = u.generatedLine
          , m = f.generatedLine
          , h = u.generatedColumn
          , p = f.generatedColumn;
        return m > d || m == d && p >= h || i.compareByGeneratedPositionsInflated(u, f) <= 0
    }
    class r {
        constructor() {
            this._array = [],
            this._sorted = !0,
            this._last = {
                generatedLine: -1,
                generatedColumn: 0
            }
        }
        unsortedForEach(f, d) {
            this._array.forEach(f, d)
        }
        add(f) {
            l(this._last, f) ? (this._last = f,
            this._array.push(f)) : (this._sorted = !1,
            this._array.push(f))
        }
        toArray() {
            return this._sorted || (this._array.sort(i.compareByGeneratedPositionsInflated),
            this._sorted = !0),
            this._array
        }
    }
    return pu.MappingList = r,
    pu
}
var mm;
function Ug() {
    if (mm)
        return fu;
    mm = 1;
    const i = Dg()
      , l = ks()
      , r = zg().ArraySet
      , u = ry().MappingList;
    class f {
        constructor(m) {
            m || (m = {}),
            this._file = l.getArg(m, "file", null),
            this._sourceRoot = l.getArg(m, "sourceRoot", null),
            this._skipValidation = l.getArg(m, "skipValidation", !1),
            this._sources = new r,
            this._names = new r,
            this._mappings = new u,
            this._sourcesContents = null
        }
        static fromSourceMap(m) {
            const h = m.sourceRoot
              , p = new f({
                file: m.file,
                sourceRoot: h
            });
            return m.eachMapping(function(x) {
                const b = {
                    generated: {
                        line: x.generatedLine,
                        column: x.generatedColumn
                    }
                };
                x.source != null && (b.source = x.source,
                h != null && (b.source = l.relative(h, b.source)),
                b.original = {
                    line: x.originalLine,
                    column: x.originalColumn
                },
                x.name != null && (b.name = x.name)),
                p.addMapping(b)
            }),
            m.sources.forEach(function(x) {
                let b = x;
                h != null && (b = l.relative(h, x)),
                p._sources.has(b) || p._sources.add(b);
                const y = m.sourceContentFor(x);
                y != null && p.setSourceContent(x, y)
            }),
            p
        }
        addMapping(m) {
            const h = l.getArg(m, "generated")
              , p = l.getArg(m, "original", null);
            let x = l.getArg(m, "source", null)
              , b = l.getArg(m, "name", null);
            this._skipValidation || this._validateMapping(h, p, x, b),
            x != null && (x = String(x),
            this._sources.has(x) || this._sources.add(x)),
            b != null && (b = String(b),
            this._names.has(b) || this._names.add(b)),
            this._mappings.add({
                generatedLine: h.line,
                generatedColumn: h.column,
                originalLine: p && p.line,
                originalColumn: p && p.column,
                source: x,
                name: b
            })
        }
        setSourceContent(m, h) {
            let p = m;
            this._sourceRoot != null && (p = l.relative(this._sourceRoot, p)),
            h != null ? (this._sourcesContents || (this._sourcesContents = Object.create(null)),
            this._sourcesContents[l.toSetString(p)] = h) : this._sourcesContents && (delete this._sourcesContents[l.toSetString(p)],
            Object.keys(this._sourcesContents).length === 0 && (this._sourcesContents = null))
        }
        applySourceMap(m, h, p) {
            let x = h;
            if (h == null) {
                if (m.file == null)
                    throw new Error(`SourceMapGenerator.prototype.applySourceMap requires either an explicit source file, or the source map's "file" property. Both were omitted.`);
                x = m.file
            }
            const b = this._sourceRoot;
            b != null && (x = l.relative(b, x));
            const y = this._mappings.toArray().length > 0 ? new r : this._sources
              , S = new r;
            this._mappings.unsortedForEach(function(w) {
                if (w.source === x && w.originalLine != null) {
                    const N = m.originalPositionFor({
                        line: w.originalLine,
                        column: w.originalColumn
                    });
                    N.source != null && (w.source = N.source,
                    p != null && (w.source = l.join(p, w.source)),
                    b != null && (w.source = l.relative(b, w.source)),
                    w.originalLine = N.line,
                    w.originalColumn = N.column,
                    N.name != null && (w.name = N.name))
                }
                const j = w.source;
                j != null && !y.has(j) && y.add(j);
                const T = w.name;
                T != null && !S.has(T) && S.add(T)
            }, this),
            this._sources = y,
            this._names = S,
            m.sources.forEach(function(w) {
                const j = m.sourceContentFor(w);
                j != null && (p != null && (w = l.join(p, w)),
                b != null && (w = l.relative(b, w)),
                this.setSourceContent(w, j))
            }, this)
        }
        _validateMapping(m, h, p, x) {
            if (h && typeof h.line != "number" && typeof h.column != "number")
                throw new Error("original.line and original.column are not numbers -- you probably meant to omit the original mapping entirely and only map the generated position. If so, pass null for the original mapping instead of an object with empty or null values.");
            if (!(m && "line"in m && "column"in m && m.line > 0 && m.column >= 0 && !h && !p && !x)) {
                if (!(m && "line"in m && "column"in m && h && "line"in h && "column"in h && m.line > 0 && m.column >= 0 && h.line > 0 && h.column >= 0 && p))
                    throw new Error("Invalid mapping: " + JSON.stringify({
                        generated: m,
                        source: p,
                        original: h,
                        name: x
                    }))
            }
        }
        _serializeMappings() {
            let m = 0, h = 1, p = 0, x = 0, b = 0, y = 0, S = "", w, j, T, N;
            const M = this._mappings.toArray();
            for (let k = 0, Y = M.length; k < Y; k++) {
                if (j = M[k],
                w = "",
                j.generatedLine !== h)
                    for (m = 0; j.generatedLine !== h; )
                        w += ";",
                        h++;
                else if (k > 0) {
                    if (!l.compareByGeneratedPositionsInflated(j, M[k - 1]))
                        continue;
                    w += ","
                }
                w += i.encode(j.generatedColumn - m),
                m = j.generatedColumn,
                j.source != null && (N = this._sources.indexOf(j.source),
                w += i.encode(N - y),
                y = N,
                w += i.encode(j.originalLine - 1 - x),
                x = j.originalLine - 1,
                w += i.encode(j.originalColumn - p),
                p = j.originalColumn,
                j.name != null && (T = this._names.indexOf(j.name),
                w += i.encode(T - b),
                b = T)),
                S += w
            }
            return S
        }
        _generateSourcesContent(m, h) {
            return m.map(function(p) {
                if (!this._sourcesContents)
                    return null;
                h != null && (p = l.relative(h, p));
                const x = l.toSetString(p);
                return Object.prototype.hasOwnProperty.call(this._sourcesContents, x) ? this._sourcesContents[x] : null
            }, this)
        }
        toJSON() {
            const m = {
                version: this._version,
                sources: this._sources.toArray(),
                names: this._names.toArray(),
                mappings: this._serializeMappings()
            };
            return this._file != null && (m.file = this._file),
            this._sourceRoot != null && (m.sourceRoot = this._sourceRoot),
            this._sourcesContents && (m.sourcesContent = this._generateSourcesContent(m.sources, m.sourceRoot)),
            m
        }
        toString() {
            return JSON.stringify(this.toJSON())
        }
    }
    return f.prototype._version = 3,
    fu.SourceMapGenerator = f,
    fu
}
var Zl = {}, xu = {}, gm;
function oy() {
    return gm || (gm = 1,
    (function(i) {
        i.GREATEST_LOWER_BOUND = 1,
        i.LEAST_UPPER_BOUND = 2;
        function l(r, u, f, d, m, h) {
            const p = Math.floor((u - r) / 2) + r
              , x = m(f, d[p], !0);
            return x === 0 ? p : x > 0 ? u - p > 1 ? l(p, u, f, d, m, h) : h === i.LEAST_UPPER_BOUND ? u < d.length ? u : -1 : p : p - r > 1 ? l(r, p, f, d, m, h) : h == i.LEAST_UPPER_BOUND ? p : r < 0 ? -1 : r
        }
        i.search = function(u, f, d, m) {
            if (f.length === 0)
                return -1;
            let h = l(-1, f.length, u, f, d, m || i.GREATEST_LOWER_BOUND);
            if (h < 0)
                return -1;
            for (; h - 1 >= 0 && d(f[h], f[h - 1], !0) === 0; )
                --h;
            return h
        }
    }
    )(xu)),
    xu
}
var Cs = {
    exports: {}
}, pm;
function qg() {
    if (pm)
        return Cs.exports;
    pm = 1;
    let i = null;
    return Cs.exports = function() {
        if (typeof i == "string")
            return fetch(i).then(r => r.arrayBuffer());
        if (i instanceof ArrayBuffer)
            return Promise.resolve(i);
        throw new Error("You must provide the string URL or ArrayBuffer contents of lib/mappings.wasm by calling SourceMapConsumer.initialize({ 'lib/mappings.wasm': ... }) before using SourceMapConsumer")
    }
    ,
    Cs.exports.initialize = l => {
        i = l
    }
    ,
    Cs.exports
}
var yu, xm;
function uy() {
    if (xm)
        return yu;
    xm = 1;
    const i = qg();
    function l() {
        this.generatedLine = 0,
        this.generatedColumn = 0,
        this.lastGeneratedColumn = null,
        this.source = null,
        this.originalLine = null,
        this.originalColumn = null,
        this.name = null
    }
    let r = null;
    return yu = function() {
        if (r)
            return r;
        const f = [];
        return r = i().then(d => WebAssembly.instantiate(d, {
            env: {
                mapping_callback(m, h, p, x, b, y, S, w, j, T) {
                    const N = new l;
                    N.generatedLine = m + 1,
                    N.generatedColumn = h,
                    p && (N.lastGeneratedColumn = x - 1),
                    b && (N.source = y,
                    N.originalLine = S + 1,
                    N.originalColumn = w,
                    j && (N.name = T)),
                    f[f.length - 1](N)
                },
                start_all_generated_locations_for() {
                    console.time("all_generated_locations_for")
                },
                end_all_generated_locations_for() {
                    console.timeEnd("all_generated_locations_for")
                },
                start_compute_column_spans() {
                    console.time("compute_column_spans")
                },
                end_compute_column_spans() {
                    console.timeEnd("compute_column_spans")
                },
                start_generated_location_for() {
                    console.time("generated_location_for")
                },
                end_generated_location_for() {
                    console.timeEnd("generated_location_for")
                },
                start_original_location_for() {
                    console.time("original_location_for")
                },
                end_original_location_for() {
                    console.timeEnd("original_location_for")
                },
                start_parse_mappings() {
                    console.time("parse_mappings")
                },
                end_parse_mappings() {
                    console.timeEnd("parse_mappings")
                },
                start_sort_by_generated_location() {
                    console.time("sort_by_generated_location")
                },
                end_sort_by_generated_location() {
                    console.timeEnd("sort_by_generated_location")
                },
                start_sort_by_original_location() {
                    console.time("sort_by_original_location")
                },
                end_sort_by_original_location() {
                    console.timeEnd("sort_by_original_location")
                }
            }
        })).then(d => ({
            exports: d.instance.exports,
            withMappingCallback: (m, h) => {
                f.push(m);
                try {
                    h()
                } finally {
                    f.pop()
                }
            }
        })).then(null, d => {
            throw r = null,
            d
        }
        ),
        r
    }
    ,
    yu
}
var ym;
function cy() {
    if (ym)
        return Zl;
    ym = 1;
    const i = ks()
      , l = oy()
      , r = zg().ArraySet;
    Dg();
    const u = qg()
      , f = uy()
      , d = Symbol("smcInternal");
    class m {
        constructor(S, w) {
            return S == d ? Promise.resolve(this) : x(S, w)
        }
        static initialize(S) {
            u.initialize(S["lib/mappings.wasm"])
        }
        static fromSourceMap(S, w) {
            return b(S, w)
        }
        static async with(S, w, j) {
            const T = await new m(S,w);
            try {
                return await j(T)
            } finally {
                T.destroy()
            }
        }
        eachMapping(S, w, j) {
            throw new Error("Subclasses must implement eachMapping")
        }
        allGeneratedPositionsFor(S) {
            throw new Error("Subclasses must implement allGeneratedPositionsFor")
        }
        destroy() {
            throw new Error("Subclasses must implement destroy")
        }
    }
    m.prototype._version = 3,
    m.GENERATED_ORDER = 1,
    m.ORIGINAL_ORDER = 2,
    m.GREATEST_LOWER_BOUND = 1,
    m.LEAST_UPPER_BOUND = 2,
    Zl.SourceMapConsumer = m;
    class h extends m {
        constructor(S, w) {
            return super(d).then(j => {
                let T = S;
                typeof S == "string" && (T = i.parseSourceMapInput(S));
                const N = i.getArg(T, "version")
                  , M = i.getArg(T, "sources").map(String)
                  , k = i.getArg(T, "names", [])
                  , Y = i.getArg(T, "sourceRoot", null)
                  , F = i.getArg(T, "sourcesContent", null)
                  , W = i.getArg(T, "mappings")
                  , oe = i.getArg(T, "file", null)
                  , I = i.getArg(T, "x_google_ignoreList", null);
                if (N != j._version)
                    throw new Error("Unsupported version: " + N);
                return j._sourceLookupCache = new Map,
                j._names = r.fromArray(k.map(String), !0),
                j._sources = r.fromArray(M, !0),
                j._absoluteSources = r.fromArray(j._sources.toArray().map(function(ye) {
                    return i.computeSourceURL(Y, ye, w)
                }), !0),
                j.sourceRoot = Y,
                j.sourcesContent = F,
                j._mappings = W,
                j._sourceMapURL = w,
                j.file = oe,
                j.x_google_ignoreList = I,
                j._computedColumnSpans = !1,
                j._mappingsPtr = 0,
                j._wasm = null,
                f().then(ye => (j._wasm = ye,
                j))
            }
            )
        }
        _findSourceIndex(S) {
            const w = this._sourceLookupCache.get(S);
            if (typeof w == "number")
                return w;
            const j = i.computeSourceURL(null, S, this._sourceMapURL);
            if (this._absoluteSources.has(j)) {
                const N = this._absoluteSources.indexOf(j);
                return this._sourceLookupCache.set(S, N),
                N
            }
            const T = i.computeSourceURL(this.sourceRoot, S, this._sourceMapURL);
            if (this._absoluteSources.has(T)) {
                const N = this._absoluteSources.indexOf(T);
                return this._sourceLookupCache.set(S, N),
                N
            }
            return -1
        }
        static fromSourceMap(S, w) {
            return new h(S.toString())
        }
        get sources() {
            return this._absoluteSources.toArray()
        }
        _getMappingsPtr() {
            return this._mappingsPtr === 0 && this._parseMappings(),
            this._mappingsPtr
        }
        _parseMappings() {
            const S = this._mappings
              , w = S.length
              , j = this._wasm.exports.allocate_mappings(w) >>> 0
              , T = new Uint8Array(this._wasm.exports.memory.buffer,j,w);
            for (let M = 0; M < w; M++)
                T[M] = S.charCodeAt(M);
            const N = this._wasm.exports.parse_mappings(j);
            if (!N) {
                const M = this._wasm.exports.get_last_error();
                let k = `Error parsing mappings (code ${M}): `;
                switch (M) {
                case 1:
                    k += "the mappings contained a negative line, column, source index, or name index";
                    break;
                case 2:
                    k += "the mappings contained a number larger than 2**32";
                    break;
                case 3:
                    k += "reached EOF while in the middle of parsing a VLQ";
                    break;
                case 4:
                    k += "invalid base 64 character while parsing a VLQ";
                    break;
                default:
                    k += "unknown error code";
                    break
                }
                throw new Error(k)
            }
            this._mappingsPtr = N
        }
        eachMapping(S, w, j) {
            const T = w || null
              , N = j || m.GENERATED_ORDER;
            this._wasm.withMappingCallback(M => {
                M.source !== null && (M.source = this._absoluteSources.at(M.source),
                M.name !== null && (M.name = this._names.at(M.name))),
                this._computedColumnSpans && M.lastGeneratedColumn === null && (M.lastGeneratedColumn = 1 / 0),
                S.call(T, M)
            }
            , () => {
                switch (N) {
                case m.GENERATED_ORDER:
                    this._wasm.exports.by_generated_location(this._getMappingsPtr());
                    break;
                case m.ORIGINAL_ORDER:
                    this._wasm.exports.by_original_location(this._getMappingsPtr());
                    break;
                default:
                    throw new Error("Unknown order of iteration.")
                }
            }
            )
        }
        allGeneratedPositionsFor(S) {
            let w = i.getArg(S, "source");
            const j = i.getArg(S, "line")
              , T = S.column || 0;
            if (w = this._findSourceIndex(w),
            w < 0)
                return [];
            if (j < 1)
                throw new Error("Line numbers must be >= 1");
            if (T < 0)
                throw new Error("Column numbers must be >= 0");
            const N = [];
            return this._wasm.withMappingCallback(M => {
                let k = M.lastGeneratedColumn;
                this._computedColumnSpans && k === null && (k = 1 / 0),
                N.push({
                    line: M.generatedLine,
                    column: M.generatedColumn,
                    lastColumn: k
                })
            }
            , () => {
                this._wasm.exports.all_generated_locations_for(this._getMappingsPtr(), w, j - 1, "column"in S, T)
            }
            ),
            N
        }
        destroy() {
            this._mappingsPtr !== 0 && (this._wasm.exports.free_mappings(this._mappingsPtr),
            this._mappingsPtr = 0)
        }
        computeColumnSpans() {
            this._computedColumnSpans || (this._wasm.exports.compute_column_spans(this._getMappingsPtr()),
            this._computedColumnSpans = !0)
        }
        originalPositionFor(S) {
            const w = {
                generatedLine: i.getArg(S, "line"),
                generatedColumn: i.getArg(S, "column")
            };
            if (w.generatedLine < 1)
                throw new Error("Line numbers must be >= 1");
            if (w.generatedColumn < 0)
                throw new Error("Column numbers must be >= 0");
            let j = i.getArg(S, "bias", m.GREATEST_LOWER_BOUND);
            j == null && (j = m.GREATEST_LOWER_BOUND);
            let T;
            if (this._wasm.withMappingCallback(N => T = N, () => {
                this._wasm.exports.original_location_for(this._getMappingsPtr(), w.generatedLine - 1, w.generatedColumn, j)
            }
            ),
            T && T.generatedLine === w.generatedLine) {
                let N = i.getArg(T, "source", null);
                N !== null && (N = this._absoluteSources.at(N));
                let M = i.getArg(T, "name", null);
                return M !== null && (M = this._names.at(M)),
                {
                    source: N,
                    line: i.getArg(T, "originalLine", null),
                    column: i.getArg(T, "originalColumn", null),
                    name: M
                }
            }
            return {
                source: null,
                line: null,
                column: null,
                name: null
            }
        }
        hasContentsOfAllSources() {
            return this.sourcesContent ? this.sourcesContent.length >= this._sources.size() && !this.sourcesContent.some(function(S) {
                return S == null
            }) : !1
        }
        sourceContentFor(S, w) {
            if (!this.sourcesContent)
                return null;
            const j = this._findSourceIndex(S);
            if (j >= 0)
                return this.sourcesContent[j];
            if (w)
                return null;
            throw new Error('"' + S + '" is not in the SourceMap.')
        }
        generatedPositionFor(S) {
            let w = i.getArg(S, "source");
            if (w = this._findSourceIndex(w),
            w < 0)
                return {
                    line: null,
                    column: null,
                    lastColumn: null
                };
            const j = {
                source: w,
                originalLine: i.getArg(S, "line"),
                originalColumn: i.getArg(S, "column")
            };
            if (j.originalLine < 1)
                throw new Error("Line numbers must be >= 1");
            if (j.originalColumn < 0)
                throw new Error("Column numbers must be >= 0");
            let T = i.getArg(S, "bias", m.GREATEST_LOWER_BOUND);
            T == null && (T = m.GREATEST_LOWER_BOUND);
            let N;
            if (this._wasm.withMappingCallback(M => N = M, () => {
                this._wasm.exports.generated_location_for(this._getMappingsPtr(), j.source, j.originalLine - 1, j.originalColumn, T)
            }
            ),
            N && N.source === j.source) {
                let M = N.lastGeneratedColumn;
                return this._computedColumnSpans && M === null && (M = 1 / 0),
                {
                    line: i.getArg(N, "generatedLine", null),
                    column: i.getArg(N, "generatedColumn", null),
                    lastColumn: M
                }
            }
            return {
                line: null,
                column: null,
                lastColumn: null
            }
        }
    }
    h.prototype.consumer = m,
    Zl.BasicSourceMapConsumer = h;
    class p extends m {
        constructor(S, w) {
            return super(d).then(j => {
                let T = S;
                typeof S == "string" && (T = i.parseSourceMapInput(S));
                const N = i.getArg(T, "version")
                  , M = i.getArg(T, "sections");
                if (N != j._version)
                    throw new Error("Unsupported version: " + N);
                let k = {
                    line: -1,
                    column: 0
                };
                return Promise.all(M.map(Y => {
                    if (Y.url)
                        throw new Error("Support for url field in sections not implemented.");
                    const F = i.getArg(Y, "offset")
                      , W = i.getArg(F, "line")
                      , oe = i.getArg(F, "column");
                    if (W < k.line || W === k.line && oe < k.column)
                        throw new Error("Section offsets must be ordered and non-overlapping.");
                    return k = F,
                    new m(i.getArg(Y, "map"),w).then(ye => ({
                        generatedOffset: {
                            generatedLine: W + 1,
                            generatedColumn: oe + 1
                        },
                        consumer: ye
                    }))
                }
                )).then(Y => (j._sections = Y,
                j))
            }
            )
        }
        get sources() {
            const S = [];
            for (let w = 0; w < this._sections.length; w++)
                for (let j = 0; j < this._sections[w].consumer.sources.length; j++)
                    S.push(this._sections[w].consumer.sources[j]);
            return S
        }
        originalPositionFor(S) {
            const w = {
                generatedLine: i.getArg(S, "line"),
                generatedColumn: i.getArg(S, "column")
            }
              , j = l.search(w, this._sections, function(N, M) {
                const k = N.generatedLine - M.generatedOffset.generatedLine;
                return k || N.generatedColumn - (M.generatedOffset.generatedColumn - 1)
            })
              , T = this._sections[j];
            return T ? T.consumer.originalPositionFor({
                line: w.generatedLine - (T.generatedOffset.generatedLine - 1),
                column: w.generatedColumn - (T.generatedOffset.generatedLine === w.generatedLine ? T.generatedOffset.generatedColumn - 1 : 0),
                bias: S.bias
            }) : {
                source: null,
                line: null,
                column: null,
                name: null
            }
        }
        hasContentsOfAllSources() {
            return this._sections.every(function(S) {
                return S.consumer.hasContentsOfAllSources()
            })
        }
        sourceContentFor(S, w) {
            for (let j = 0; j < this._sections.length; j++) {
                const N = this._sections[j].consumer.sourceContentFor(S, !0);
                if (N)
                    return N
            }
            if (w)
                return null;
            throw new Error('"' + S + '" is not in the SourceMap.')
        }
        _findSectionIndex(S) {
            for (let w = 0; w < this._sections.length; w++) {
                const {consumer: j} = this._sections[w];
                if (j._findSourceIndex(S) !== -1)
                    return w
            }
            return -1
        }
        generatedPositionFor(S) {
            const w = this._findSectionIndex(i.getArg(S, "source"))
              , j = w >= 0 ? this._sections[w] : null
              , T = w >= 0 && w + 1 < this._sections.length ? this._sections[w + 1] : null
              , N = j && j.consumer.generatedPositionFor(S);
            if (N && N.line !== null) {
                const M = j.generatedOffset.generatedLine - 1
                  , k = j.generatedOffset.generatedColumn - 1;
                return N.line === 1 && (N.column += k,
                typeof N.lastColumn == "number" && (N.lastColumn += k)),
                N.lastColumn === 1 / 0 && T && N.line === T.generatedOffset.generatedLine && (N.lastColumn = T.generatedOffset.generatedColumn - 2),
                N.line += M,
                N
            }
            return {
                line: null,
                column: null,
                lastColumn: null
            }
        }
        allGeneratedPositionsFor(S) {
            const w = this._findSectionIndex(i.getArg(S, "source"))
              , j = w >= 0 ? this._sections[w] : null
              , T = w >= 0 && w + 1 < this._sections.length ? this._sections[w + 1] : null;
            return j ? j.consumer.allGeneratedPositionsFor(S).map(N => {
                const M = j.generatedOffset.generatedLine - 1
                  , k = j.generatedOffset.generatedColumn - 1;
                return N.line === 1 && (N.column += k,
                typeof N.lastColumn == "number" && (N.lastColumn += k)),
                N.lastColumn === 1 / 0 && T && N.line === T.generatedOffset.generatedLine && (N.lastColumn = T.generatedOffset.generatedColumn - 2),
                N.line += M,
                N
            }
            ) : []
        }
        eachMapping(S, w, j) {
            this._sections.forEach( (T, N) => {
                const M = N + 1 < this._sections.length ? this._sections[N + 1] : null
                  , {generatedOffset: k} = T
                  , Y = k.generatedLine - 1
                  , F = k.generatedColumn - 1;
                T.consumer.eachMapping(function(W) {
                    W.generatedLine === 1 && (W.generatedColumn += F,
                    typeof W.lastGeneratedColumn == "number" && (W.lastGeneratedColumn += F)),
                    W.lastGeneratedColumn === 1 / 0 && M && W.generatedLine === M.generatedOffset.generatedLine && (W.lastGeneratedColumn = M.generatedOffset.generatedColumn - 2),
                    W.generatedLine += Y,
                    S.call(this, W)
                }, w, j)
            }
            )
        }
        computeColumnSpans() {
            for (let S = 0; S < this._sections.length; S++)
                this._sections[S].consumer.computeColumnSpans()
        }
        destroy() {
            for (let S = 0; S < this._sections.length; S++)
                this._sections[S].consumer.destroy()
        }
    }
    Zl.IndexedSourceMapConsumer = p;
    function x(y, S) {
        let w = y;
        typeof y == "string" && (w = i.parseSourceMapInput(y));
        const j = w.sections != null ? new p(w,S) : new h(w,S);
        return Promise.resolve(j)
    }
    function b(y, S) {
        return h.fromSourceMap(y, S)
    }
    return Zl
}
var vu = {}, vm;
function fy() {
    if (vm)
        return vu;
    vm = 1;
    const i = Ug().SourceMapGenerator
      , l = ks()
      , r = /(\r?\n)/
      , u = 10
      , f = "$$$isSourceNode$$$";
    class d {
        constructor(h, p, x, b, y) {
            this.children = [],
            this.sourceContents = {},
            this.line = h ?? null,
            this.column = p ?? null,
            this.source = x ?? null,
            this.name = y ?? null,
            this[f] = !0,
            b != null && this.add(b)
        }
        static fromStringWithSourceMap(h, p, x) {
            const b = new d
              , y = h.split(r);
            let S = 0;
            const w = function() {
                const Y = W()
                  , F = W() || "";
                return Y + F;
                function W() {
                    return S < y.length ? y[S++] : void 0
                }
            };
            let j = 1, T = 0, N = null, M;
            return p.eachMapping(function(Y) {
                if (N !== null)
                    if (j < Y.generatedLine)
                        k(N, w()),
                        j++,
                        T = 0;
                    else {
                        M = y[S] || "";
                        const F = M.substr(0, Y.generatedColumn - T);
                        y[S] = M.substr(Y.generatedColumn - T),
                        T = Y.generatedColumn,
                        k(N, F),
                        N = Y;
                        return
                    }
                for (; j < Y.generatedLine; )
                    b.add(w()),
                    j++;
                T < Y.generatedColumn && (M = y[S] || "",
                b.add(M.substr(0, Y.generatedColumn)),
                y[S] = M.substr(Y.generatedColumn),
                T = Y.generatedColumn),
                N = Y
            }, this),
            S < y.length && (N && k(N, w()),
            b.add(y.splice(S).join(""))),
            p.sources.forEach(function(Y) {
                const F = p.sourceContentFor(Y);
                F != null && (x != null && (Y = l.join(x, Y)),
                b.setSourceContent(Y, F))
            }),
            b;
            function k(Y, F) {
                if (Y === null || Y.source === void 0)
                    b.add(F);
                else {
                    const W = x ? l.join(x, Y.source) : Y.source;
                    b.add(new d(Y.originalLine,Y.originalColumn,W,F,Y.name))
                }
            }
        }
        add(h) {
            if (Array.isArray(h))
                h.forEach(function(p) {
                    this.add(p)
                }, this);
            else if (h[f] || typeof h == "string")
                h && this.children.push(h);
            else
                throw new TypeError("Expected a SourceNode, string, or an array of SourceNodes and strings. Got " + h);
            return this
        }
        prepend(h) {
            if (Array.isArray(h))
                for (let p = h.length - 1; p >= 0; p--)
                    this.prepend(h[p]);
            else if (h[f] || typeof h == "string")
                this.children.unshift(h);
            else
                throw new TypeError("Expected a SourceNode, string, or an array of SourceNodes and strings. Got " + h);
            return this
        }
        walk(h) {
            let p;
            for (let x = 0, b = this.children.length; x < b; x++)
                p = this.children[x],
                p[f] ? p.walk(h) : p !== "" && h(p, {
                    source: this.source,
                    line: this.line,
                    column: this.column,
                    name: this.name
                })
        }
        join(h) {
            let p, x;
            const b = this.children.length;
            if (b > 0) {
                for (p = [],
                x = 0; x < b - 1; x++)
                    p.push(this.children[x]),
                    p.push(h);
                p.push(this.children[x]),
                this.children = p
            }
            return this
        }
        replaceRight(h, p) {
            const x = this.children[this.children.length - 1];
            return x[f] ? x.replaceRight(h, p) : typeof x == "string" ? this.children[this.children.length - 1] = x.replace(h, p) : this.children.push("".replace(h, p)),
            this
        }
        setSourceContent(h, p) {
            this.sourceContents[l.toSetString(h)] = p
        }
        walkSourceContents(h) {
            for (let x = 0, b = this.children.length; x < b; x++)
                this.children[x][f] && this.children[x].walkSourceContents(h);
            const p = Object.keys(this.sourceContents);
            for (let x = 0, b = p.length; x < b; x++)
                h(l.fromSetString(p[x]), this.sourceContents[p[x]])
        }
        toString() {
            let h = "";
            return this.walk(function(p) {
                h += p
            }),
            h
        }
        toStringWithSourceMap(h) {
            const p = {
                code: "",
                line: 1,
                column: 0
            }
              , x = new i(h);
            let b = !1
              , y = null
              , S = null
              , w = null
              , j = null;
            return this.walk(function(T, N) {
                p.code += T,
                N.source !== null && N.line !== null && N.column !== null ? ((y !== N.source || S !== N.line || w !== N.column || j !== N.name) && x.addMapping({
                    source: N.source,
                    original: {
                        line: N.line,
                        column: N.column
                    },
                    generated: {
                        line: p.line,
                        column: p.column
                    },
                    name: N.name
                }),
                y = N.source,
                S = N.line,
                w = N.column,
                j = N.name,
                b = !0) : b && (x.addMapping({
                    generated: {
                        line: p.line,
                        column: p.column
                    }
                }),
                y = null,
                b = !1);
                for (let M = 0, k = T.length; M < k; M++)
                    T.charCodeAt(M) === u ? (p.line++,
                    p.column = 0,
                    M + 1 === k ? (y = null,
                    b = !1) : b && x.addMapping({
                        source: N.source,
                        original: {
                            line: N.line,
                            column: N.column
                        },
                        generated: {
                            line: p.line,
                            column: p.column
                        },
                        name: N.name
                    })) : p.column++
            }),
            this.walkSourceContents(function(T, N) {
                x.setSourceContent(T, N)
            }),
            {
                code: p.code,
                map: x
            }
        }
    }
    return vu.SourceNode = d,
    vu
}
var bm;
function dy() {
    return bm || (bm = 1,
    Xl.SourceMapGenerator = Ug().SourceMapGenerator,
    Xl.SourceMapConsumer = cy().SourceMapConsumer,
    Xl.SourceNode = fy().SourceNode),
    Xl
}
var Uu = dy();
function hy(i, l, r) {
    const u = i[l];
    if (!u)
        return {
            lineIndex: l,
            column: r
        };
    const f = u.trim()
      , d = /^<\/[A-Za-z][A-Za-z0-9\-_.]*\s*>$/.test(f)
      , m = /<\/[A-Za-z][A-Za-z0-9\-_.]*\s*>$/.test(f);
    let h = !1;
    if (r != null) {
        const p = u.substring(0, r);
        h = /<\/[A-Za-z][A-Za-z0-9\-_.]*\s*>$/.test(p)
    }
    if (d || m || h) {
        if (r != null) {
            const p = u.substring(r)
              , x = p.match(/<([A-Za-z][A-Za-z0-9\-_.]*)/);
            if (x && p[x.index + 1] !== "/")
                return {
                    lineIndex: l,
                    column: r + x.index + 1
                }
        }
        for (let p = l + 1; p < i.length && p < l + 50; p++) {
            const x = i[p]
              , b = x.match(/<([A-Za-z][A-Za-z0-9\-_.]*)/);
            if (b && x[b.index + 1] !== "/")
                return {
                    lineIndex: p,
                    column: b.index + 1
                }
        }
    }
    return {
        lineIndex: l,
        column: r
    }
}
function Zu(i, l, r) {
    let u = 0;
    for (let f = l; f < i.length; f++) {
        const d = i[f]
          , m = f === l ? r : 0;
        for (let h = m; h < d.length; h++) {
            const p = d[h];
            if (p === "{")
                u++;
            else if (p === "}")
                u--;
            else if (u === 0) {
                if (p === "/" && d[h + 1] === ">")
                    return {
                        lineIndex: f,
                        columnEnd: h + 2,
                        isSelfClosing: !0
                    };
                if (p === ">")
                    return {
                        lineIndex: f,
                        columnEnd: h + 1,
                        isSelfClosing: !1
                    }
            }
        }
    }
}
function Hg(i, l, r, u) {
    let f = 1;
    const d = new RegExp(`<${l}(?=\\s|>|/>)`,"g")
      , m = new RegExp(`</${l}\\s*>`,"g");
    for (let h = r; h < i.length; h++) {
        const p = h === r ? u : 0
          , x = i[h].substring(p)
          , b = [];
        let y;
        for (d.lastIndex = 0; (y = d.exec(x)) !== null; ) {
            const S = Zu([x], 0, y.index + y[0].length);
            S && !S.isSelfClosing && b.push({
                type: "open",
                index: y.index,
                length: y[0].length
            })
        }
        for (m.lastIndex = 0; (y = m.exec(x)) !== null; )
            b.push({
                type: "close",
                index: y.index,
                length: y[0].length
            });
        b.sort( (S, w) => S.index - w.index);
        for (const S of b)
            if (S.type === "open")
                f++;
            else if (S.type === "close" && (f--,
            f === 0))
                return {
                    lineIndex: h,
                    columnEnd: p + S.index + S.length
                }
    }
}
function wm(i, l, r) {
    let u;
    for (let f = l; f >= 0; f--) {
        const d = i[f]
          , m = /<([A-Za-z][A-Za-z0-9\-_.]*)/g;
        let h;
        for (; (h = m.exec(d)) !== null; ) {
            const p = h.index
              , x = h[1];
            if (d[p + 1] === "/" || !(f < l || f === l && p <= (r ?? d.length)))
                continue;
            const y = p + h[0].length
              , S = Zu(i, f, y);
            if (!S)
                continue;
            let w = f
              , j = S.columnEnd;
            if (!S.isSelfClosing) {
                const N = Hg(i, x, f, S.columnEnd);
                if (!N)
                    continue;
                w = N.lineIndex,
                j = N.columnEnd
            }
            (f < l || f === l && p <= (r ?? d.length)) && (w > l || w === l && j >= (r ?? 0)) && (!u || w - f < u.closeLineIndex - u.lineIndex || w - f === u.closeLineIndex - u.lineIndex && j - p < u.closeColumnEnd - u.columnStart) && (u = {
                tagName: x,
                lineIndex: f,
                columnStart: p,
                columnEnd: S.columnEnd,
                isSelfClosing: S.isSelfClosing,
                closeLineIndex: w,
                closeColumnEnd: j
            })
        }
    }
    return u
}
function my(i, l, r) {
    const u = new RegExp(`<(${r})(?=\\s|>|/>)`,"i");
    for (let f = l + 1; f < i.length && f < l + 50; f++) {
        const d = i[f]
          , m = u.exec(d);
        if (m) {
            const h = m.index
              , p = m[1]
              , x = h + m[0].length
              , b = Zu(i, f, x);
            if (!b)
                continue;
            let y = f
              , S = b.columnEnd;
            if (!b.isSelfClosing) {
                const w = Hg(i, p, f, b.columnEnd);
                if (!w)
                    continue;
                y = w.lineIndex,
                S = w.columnEnd
            }
            return {
                tagName: p,
                lineIndex: f,
                columnStart: h,
                columnEnd: b.columnEnd,
                isSelfClosing: b.isSelfClosing,
                closeLineIndex: y,
                closeColumnEnd: S
            }
        }
    }
}
function gy(i, l, r, u, f) {
    if (l === u)
        return i[l].substring(r, f);
    let d = i[l].substring(r);
    for (let m = l + 1; m < u; m++)
        d += `
` + i[m];
    return d += `
` + i[u].substring(0, f),
    d
}
function py(i, l, r=10) {
    const u = i.split(`
`)
      , f = Math.max(0, l - r - 1)
      , d = Math.min(u.length - 1, l + r - 1)
      , m = [];
    for (let h = f; h <= d; h++) {
        const p = h + 1
          , y = `${p === l ? ">>>" : "   "} ${p.toString().padStart(4, " ")} | ${u[h] || ""}`;
        m.push(y)
    }
    return m.join(`
`)
}
async function xy(i) {
    try {
        const l = await fetch(i);
        if (!l.ok)
            throw new Error(`Failed to load source map: ${l.status}`);
        return await l.json()
    } catch (l) {
        const r = l instanceof Error ? l.message : String(l);
        console.warn("Error loading source map from", i, r)
    }
}
let bu = !1;
const Ka = new Map
  , yy = 300 * 1e3
  , vy = 1e3;
setInterval( () => {
    const i = Date.now();
    for (const [l,r] of Ka.entries())
        i - r.timestamp > yy && Ka.delete(l)
}
, 6e4);
async function by() {
    if (!bu)
        try {
            await Uu.SourceMapConsumer.initialize({
                "lib/mappings.wasm": "https://unpkg.com/source-map@0.7.6/lib/mappings.wasm"
            }),
            bu = !0
        } catch (i) {
            console.warn("Failed to initialize SourceMapConsumer:", i);
            try {
                await Uu.SourceMapConsumer.initialize({}),
                bu = !0
            } catch (l) {
                throw console.error("SourceMapConsumer initialization failed completely:", l),
                l
            }
        }
}
function wy(i) {
    if (!i || !i.stack)
        return `no-stack-${i?.message || "unknown"}`;
    const u = i.stack.split(`
`).slice(0, 6).map(f => f.replace(/\?t=\d+/g, "").replace(/\?v=[\w\d]+/g, "").replace(/\d{13,}/g, "TIMESTAMP"));
    return `${i.name || "Error"}-${i.message}-${u.join("|")}`
}
const Sy = "preview-inject/";
async function Wl(i, l=10, r) {
    if (!i || !i.stack)
        return {
            errorMessage: i?.message || "",
            mappedStack: i?.stack || "",
            sourceContext: []
        };
    const u = wy(i);
    if (Ka.has(u)) {
        const y = Ka.get(u);
        return console.log("Using cached error mapping for:", u),
        y
    }
    if (Ka.size >= vy)
        return null;
    await by();
    const f = i.stack.split(`
`)
      , d = []
      , m = []
      , h = new Map
      , p = new Map;
    let x = 0;
    for (const y of f) {
        const S = y.match(/at\s+(.+?)\s+\((.+?):(\d+):(\d+)\)|at\s+(.+?):(\d+):(\d+)|([^@]*)@(.+?):(\d+):(\d+)/);
        if (!S) {
            d.push(y);
            continue
        }
        let w, j, T, N;
        S[1] ? (w = S[1],
        j = S[2],
        T = parseInt(S[3]),
        N = parseInt(S[4])) : S[5] ? (w = "<anonymous>",
        j = S[5],
        T = parseInt(S[6]),
        N = parseInt(S[7])) : (w = S[8],
        j = S[9],
        T = parseInt(S[10]),
        N = parseInt(S[11]));
        try {
            const M = `${j}.map`;
            let k = h.get(M);
            if (!k) {
                const F = await xy(M);
                k = await new Uu.SourceMapConsumer(F),
                h.set(M, k)
            }
            const Y = k.originalPositionFor({
                line: T,
                column: N
            });
            if (Y.source) {
                if (Y.source.includes(Sy))
                    continue;
                const F = Y.source.split("/").filter(I => I !== "..").join("/")
                  , oe = `    at ${Y.name || w} (${F}:${Y.line}:${Y.column})`;
                if (d.push(oe),
                Y.line && Y.column && x < l) {
                    x++;
                    try {
                        const I = await jy(k, Y.source, p);
                        if (I) {
                            const ye = F.includes("node_modules")
                              , Ce = /\.(tsx|jsx)$/.test(F);
                            let V;
                            if (!ye && Ce) {
                                const K = Ny(I, Y.line, Y.column, r);
                                K && (V = {
                                    tagName: K.tagName,
                                    code: K.code,
                                    context: K.context,
                                    startLine: K.startLine,
                                    endLine: K.endLine
                                })
                            }
                            const X = py(I, Y.line, ye ? 1 : 10);
                            m.push({
                                file: F,
                                line: Y.line,
                                column: Y.column,
                                context: X,
                                closedBlock: V
                            })
                        }
                    } catch (I) {
                        console.warn("Failed to extract source context:", I)
                    }
                }
            } else
                d.push(y)
        } catch (M) {
            console.warn("Failed to map stack line:", y, M),
            d.push(y)
        }
    }
    for (const y of h.values())
        y.destroy();
    const b = {
        errorMessage: i?.message || "",
        mappedStack: d.join(`
`),
        sourceContext: m
    };
    return b.timestamp = Date.now(),
    Ka.set(u, b),
    b
}
async function jy(i, l, r) {
    if (r.has(l))
        return r.get(l) || null;
    const u = i.sourceContentFor(l);
    return u ? (r.set(l, u),
    u) : null
}
function Ny(i, l, r, u) {
    const f = i.split(`
`);
    let d = l - 1;
    if (d < 0 || d >= f.length)
        return;
    let m = wm(f, d, r);
    if (u && m) {
        const w = u.toLowerCase()
          , j = m.tagName.toLowerCase();
        if (w !== j) {
            const T = my(f, d, w);
            T && (m = T)
        }
    } else if (!m) {
        const w = hy(f, d, r);
        m = wm(f, w.lineIndex, w.column)
    }
    if (!m)
        return;
    const {tagName: h, lineIndex: p, columnStart: x, closeLineIndex: b, closeColumnEnd: y, isSelfClosing: S} = m;
    return {
        tagName: h,
        code: gy(f, p, x, b, y),
        context: f.slice(p, b + 1).join(`
`),
        startLine: p + 1,
        endLine: b + 1,
        isSelfClosing: S
    }
}
class Ey {
    client;
    originalConsoleError;
    constructor() {
        const l = Qx();
        l.length > 0 && l.forEach(r => {
            r.type === "console.error" ? this.handleConsoleError(r.args) : r.type === "runtime" && this.handleError(r.args)
        }
        ),
        this.client = new $a(window.parent),
        this.originalConsoleError = console.error,
        this.initErrorHandlers()
    }
    initErrorHandlers() {
        window.addEventListener("error", this.handleError.bind(this)),
        window.addEventListener("unhandledrejection", this.handlePromiseRejection.bind(this)),
        this.interceptConsoleError()
    }
    async handleError(l) {
        const r = l.target;
        if (!(r && r instanceof HTMLElement && r.tagName && ["IMG", "SCRIPT", "LINK", "VIDEO", "AUDIO", "SOURCE", "IFRAME"].includes(r.tagName)) && l.error && l.error.stack)
            try {
                const u = await Wl(l.error);
                this.sendError(u)
            } catch (u) {
                console.warn("Failed to map error stack:", u)
            }
    }
    async handlePromiseRejection(l) {
        const r = l.reason instanceof Error ? l.reason : new Error(String(l.reason));
        if (r.stack)
            try {
                const u = await Wl(r);
                this.sendError(u)
            } catch (u) {
                console.warn("Failed to map promise rejection stack:", u)
            }
    }
    interceptConsoleError() {
        console.error = (...l) => {
            this.originalConsoleError.apply(console, l);
            const r = l.find(u => u instanceof Error);
            if (r && r.stack)
                this.handleConsoleError(r);
            else if (l.length > 0) {
                const u = l.map(d => typeof d == "object" ? JSON.stringify(d) : String(d)).join(" ")
                  , f = new Error(u);
                this.handleConsoleError(f)
            }
        }
    }
    async handleConsoleError(l) {
        try {
            const r = await Wl(l);
            this.sendError(r)
        } catch (r) {
            console.warn("Failed to map console error stack:", r)
        }
    }
    reportError(l) {
        this.handleReactError(l)
    }
    async handleReactError(l) {
        try {
            const r = await Wl(l);
            this.sendError(r)
        } catch (r) {
            console.warn("Failed to map React error stack:", r)
        }
    }
    async sendError(l) {
        if (!l) {
            console.warn("error is too many");
            return
        }
        if (l.sourceContext.length !== 0)
            try {
                await this.client.post("runtime-error", l)
            } catch (r) {
                console.warn("Failed to send error to parent:", r)
            }
    }
    destroy() {
        console.error = this.originalConsoleError,
        this.client.destroy()
    }
}
function Cy() {
    const i = new Ey;
    return window.runtimeErrorCollector = i,
    i
}
class _y {
    _client;
    constructor() {
        this._client = new $a(window.parent),
        this._domContentLoadedListener()
    }
    _domContentLoadedListener() {
        const l = () => {
            console.log("DOMContentLoaded"),
            this._client.post("DOMContentLoaded"),
            document.removeEventListener("DOMContentLoaded", l)
        }
        ;
        document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", l) : (console.log("DOMContentLoaded"),
        this._client.post("DOMContentLoaded"))
    }
}
function Ty() {
    return new _y
}
const Ku = i => {
    const l = "/preview/cc372110-ccb4-40fa-8d9a-04a03a6c45ae/7126352";
    return i.startsWith(l) ? i.replaceAll(l, "") || "/" : i || "/"
}
  , Ay = "modulepreload"
  , Oy = function(i) {
    return "/preview/cc372110-ccb4-40fa-8d9a-04a03a6c45ae/7126352/" + i
}
  , Sm = {}
  , Bg = function(l, r, u) {
    let f = Promise.resolve();
    if (r && r.length > 0) {
        let x = function(b) {
            return Promise.all(b.map(y => Promise.resolve(y).then(S => ({
                status: "fulfilled",
                value: S
            }), S => ({
                status: "rejected",
                reason: S
            }))))
        };
        var m = x;
        document.getElementsByTagName("link");
        const h = document.querySelector("meta[property=csp-nonce]")
          , p = h?.nonce || h?.getAttribute("nonce");
        f = x(r.map(b => {
            if (b = Oy(b),
            b in Sm)
                return;
            Sm[b] = !0;
            const y = b.endsWith(".css")
              , S = y ? '[rel="stylesheet"]' : "";
            if (document.querySelector(`link[href="${b}"]${S}`))
                return;
            const w = document.createElement("link");
            if (w.rel = y ? "stylesheet" : Ay,
            y || (w.as = "script"),
            w.crossOrigin = "",
            w.href = b,
            p && w.setAttribute("nonce", p),
            document.head.appendChild(w),
            y)
                return new Promise( (j, T) => {
                    w.addEventListener("load", j),
                    w.addEventListener("error", () => T(new Error(`Unable to preload CSS for ${b}`)))
                }
                )
        }
        ))
    }
    function d(h) {
        const p = new Event("vite:preloadError",{
            cancelable: !0
        });
        if (p.payload = h,
        window.dispatchEvent(p),
        !p.defaultPrevented)
            throw h
    }
    return f.then(h => {
        for (const p of h || [])
            p.status === "rejected" && d(p.reason);
        return l().catch(d)
    }
    )
};
async function Ry() {
    await await Bg( () => Promise.resolve().then( () => Y2), []).then(l => l.navigatePromise).catch(l => (console.error(l),
    Promise.resolve( () => {}
    ))),
    window.REACT_APP_ROUTER = {
        push: (l, r) => {
            window.REACT_APP_NAVIGATE(l, r)
        }
        ,
        replace: (l, r, u) => {
            window.REACT_APP_NAVIGATE(l, {
                replace: !0,
                ...u
            })
        }
        ,
        forward: () => {
            window.REACT_APP_NAVIGATE(1)
        }
        ,
        back: () => {
            window.REACT_APP_NAVIGATE(-1)
        }
        ,
        refresh: () => {
            window.REACT_APP_NAVIGATE(0)
        }
        ,
        prefetch: (l, r) => {
            window.REACT_APP_NAVIGATE(l, r)
        }
    }
}
const kg = new Promise(i => {
    Ry().then( () => {
        i(window.REACT_APP_ROUTER)
    }
    )
}
)
  , Fu = () => window.REACT_APP_ROUTER
  , Ju = new $a(window.parent)
  , qu = async (i, l) => {
    await Ju.post("routeWillChange", {
        next: Ku(i)
    }, l)
}
;
function Ly(i) {
    const l = document.querySelector(i);
    l && l.scrollIntoView({
        behavior: "smooth"
    })
}
function My() {
    const i = window.open;
    return window.open = function(l, r, u) {
        return l && typeof l == "string" && l.startsWith("#") ? (Ly(l),
        null) : (i(l, "_blank", u),
        null)
    }
    ,
    () => {
        window.open = i
    }
}
function Dy() {
    const i = async l => {
        const u = l.target.closest("a");
        if (!u || u.tagName !== "A")
            return;
        const f = u.getAttribute("href");
        if (f && !["#", "javascript:void(0)", ""].includes(f) && !f.startsWith("#")) {
            if (l.preventDefault(),
            f.startsWith("/")) {
                const d = Fu();
                await qu(f, {
                    timeout: 500
                });
                const m = Ku(f);
                d.push(m);
                return
            }
            window.open(u.href, "_blank")
        }
    }
    ;
    return window.addEventListener("click", i, !0),
    () => {
        window.removeEventListener("click", i, !0)
    }
}
const jm = i => i.startsWith("http://") || i.startsWith("https://");
function zy(i) {
    return !i || typeof i != "string" ? !1 : i.indexOf("accounts.google.com") !== -1 || i.indexOf("googleapis.com/oauth") !== -1 || i.indexOf("/auth/") !== -1 && i.indexOf("provider=google") !== -1
}
function Uy() {
    const i = () => {
        const l = Fu()
          , r = l.push;
        l.push = async function(f, d, m) {
            return jm(f) ? (window.open(f, "_blank"),
            Promise.resolve(!1)) : (await qu(f, {
                timeout: 500
            }),
            r.call(this, f, d, m))
        }
        ;
        const u = l.replace;
        l.replace = async function(f, d, m) {
            return jm(f) ? (window.open(f, "_blank"),
            Promise.resolve(!1)) : (await qu(f, {
                timeout: 500
            }),
            u.call(this, f, d, m))
        }
    }
    ;
    return window.addEventListener("load", i),
    () => {
        window.removeEventListener("load", i)
    }
}
function qy() {
    if (!("navigation"in window))
        return () => {}
        ;
    const i = l => {
        zy(l.destination.url) && Ju.post("google-auth-blocked", {
            url: l.destination.url || ""
        })
    }
    ;
    return window.navigation.addEventListener("navigate", i),
    () => {
        window.navigation.removeEventListener("navigate", i)
    }
}
async function Hy() {
    await kg;
    const i = My()
      , l = Dy()
      , r = Uy()
      , u = qy();
    return () => {
        Ju.destroy(),
        i(),
        l(),
        r(),
        u()
    }
}
async function By() {
    const i = await Bg( () => Promise.resolve().then( () => k2), void 0).then(d => d.default).catch(d => []);
    let l = []
      , r = 0;
    function u(d, m) {
        const {path: h="", children: p, index: x} = d;
        r++;
        const b = x === !0 || h === ""
          , y = h && h[0] === "/"
          , S = b ? m.path : `${m.path}/${h}`
          , w = y && !b ? h : S
          , j = {
            id: r,
            parentId: m.id,
            path: "/" + w.split("/").filter(Boolean).join("/")
        };
        /\*/.test(j.path) || l.push(j),
        p && p.forEach(T => u(T, j))
    }
    i.forEach(d => u(d, {
        id: 0,
        path: ""
    }));
    const f = new Set;
    return l = l.filter(d => f.has(d.path) ? !1 : (f.add(d.path),
    !0)),
    l
}
async function ky() {
    const i = new $a(window.parent)
      , l = await By();
    window.REACT_APP_ROUTES = l,
    i.post("routes", {
        routes: l
    }),
    i.on("getRouteInfo", async y => l),
    await kg,
    i.on("routeAction", async y => {
        const S = Fu()
          , {action: w, route: j} = y;
        switch (w) {
        case "goForward":
            S.forward();
            break;
        case "goBack":
            S.back();
            break;
        case "refresh":
            S.refresh();
            break;
        case "goTo":
            j && S.push(j);
            break;
        default:
            console.warn("Unknown action:", w)
        }
    }
    );
    function r() {
        const y = window.history.state?.index ?? 0
          , S = window.history.length > y + 1
          , w = y > 0
          , j = window.location.pathname;
        i.post("updateNavigationState", {
            canGoForward: S,
            canGoBack: w,
            currentRoute: Ku(j)
        })
    }
    function u() {
        const y = new MutationObserver(w => {
            w.forEach(j => {
                (j.type === "childList" || j.type === "characterData") && i.post("titleChanged", {
                    title: document.title
                })
            }
            )
        }
        )
          , S = document.querySelector("title");
        return i.post("titleChanged", {
            title: document.title
        }),
        S && y.observe(S, {
            childList: !0,
            characterData: !0,
            subtree: !0
        }),
        y
    }
    let f = u();
    function d() {
        f.disconnect(),
        setTimeout( () => {
            f = u()
        }
        , 100)
    }
    const m = window.history.pushState
      , h = window.history.replaceState
      , p = window.history.go
      , x = window.history.back
      , b = window.history.forward;
    return window.history.pushState = function(y, S, w) {
        m.apply(this, arguments),
        r(),
        d()
    }
    ,
    window.history.replaceState = function(y, S, w) {
        h.apply(this, arguments),
        r(),
        d()
    }
    ,
    window.history.go = function(y) {
        p.apply(this, arguments),
        setTimeout( () => {
            r(),
            d()
        }
        , 100)
    }
    ,
    window.history.back = function() {
        x.apply(this, arguments),
        setTimeout( () => {
            r(),
            d()
        }
        , 100)
    }
    ,
    window.history.forward = function() {
        b.apply(this, arguments),
        setTimeout( () => {
            r(),
            d()
        }
        , 100)
    }
    ,
    {
        destroy: () => {
            i.destroy(),
            f.disconnect()
        }
    }
}
var wu = {
    exports: {}
}
  , ie = {};
var Nm;
function Gy() {
    if (Nm)
        return ie;
    Nm = 1;
    var i = Symbol.for("react.transitional.element")
      , l = Symbol.for("react.portal")
      , r = Symbol.for("react.fragment")
      , u = Symbol.for("react.strict_mode")
      , f = Symbol.for("react.profiler")
      , d = Symbol.for("react.consumer")
      , m = Symbol.for("react.context")
      , h = Symbol.for("react.forward_ref")
      , p = Symbol.for("react.suspense")
      , x = Symbol.for("react.memo")
      , b = Symbol.for("react.lazy")
      , y = Symbol.for("react.activity")
      , S = Symbol.iterator;
    function w(C) {
        return C === null || typeof C != "object" ? null : (C = S && C[S] || C["@@iterator"],
        typeof C == "function" ? C : null)
    }
    var j = {
        isMounted: function() {
            return !1
        },
        enqueueForceUpdate: function() {},
        enqueueReplaceState: function() {},
        enqueueSetState: function() {}
    }
      , T = Object.assign
      , N = {};
    function M(C, H, Z) {
        this.props = C,
        this.context = H,
        this.refs = N,
        this.updater = Z || j
    }
    M.prototype.isReactComponent = {},
    M.prototype.setState = function(C, H) {
        if (typeof C != "object" && typeof C != "function" && C != null)
            throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
        this.updater.enqueueSetState(this, C, H, "setState")
    }
    ,
    M.prototype.forceUpdate = function(C) {
        this.updater.enqueueForceUpdate(this, C, "forceUpdate")
    }
    ;
    function k() {}
    k.prototype = M.prototype;
    function Y(C, H, Z) {
        this.props = C,
        this.context = H,
        this.refs = N,
        this.updater = Z || j
    }
    var F = Y.prototype = new k;
    F.constructor = Y,
    T(F, M.prototype),
    F.isPureReactComponent = !0;
    var W = Array.isArray;
    function oe() {}
    var I = {
        H: null,
        A: null,
        T: null,
        S: null
    }
      , ye = Object.prototype.hasOwnProperty;
    function Ce(C, H, Z) {
        var J = Z.ref;
        return {
            $$typeof: i,
            type: C,
            key: H,
            ref: J !== void 0 ? J : null,
            props: Z
        }
    }
    function V(C, H) {
        return Ce(C.type, H, C.props)
    }
    function X(C) {
        return typeof C == "object" && C !== null && C.$$typeof === i
    }
    function K(C) {
        var H = {
            "=": "=0",
            ":": "=2"
        };
        return "$" + C.replace(/[=:]/g, function(Z) {
            return H[Z]
        })
    }
    var ne = /\/+/g;
    function ue(C, H) {
        return typeof C == "object" && C !== null && C.key != null ? K("" + C.key) : H.toString(36)
    }
    function fe(C) {
        switch (C.status) {
        case "fulfilled":
            return C.value;
        case "rejected":
            throw C.reason;
        default:
            switch (typeof C.status == "string" ? C.then(oe, oe) : (C.status = "pending",
            C.then(function(H) {
                C.status === "pending" && (C.status = "fulfilled",
                C.value = H)
            }, function(H) {
                C.status === "pending" && (C.status = "rejected",
                C.reason = H)
            })),
            C.status) {
            case "fulfilled":
                return C.value;
            case "rejected":
                throw C.reason
            }
        }
        throw C
    }
    function z(C, H, Z, J, se) {
        var de = typeof C;
        (de === "undefined" || de === "boolean") && (C = null);
        var Ee = !1;
        if (C === null)
            Ee = !0;
        else
            switch (de) {
            case "bigint":
            case "string":
            case "number":
                Ee = !0;
                break;
            case "object":
                switch (C.$$typeof) {
                case i:
                case l:
                    Ee = !0;
                    break;
                case b:
                    return Ee = C._init,
                    z(Ee(C._payload), H, Z, J, se)
                }
            }
        if (Ee)
            return se = se(C),
            Ee = J === "" ? "." + ue(C, 0) : J,
            W(se) ? (Z = "",
            Ee != null && (Z = Ee.replace(ne, "$&/") + "/"),
            z(se, H, Z, "", function(Ia) {
                return Ia
            })) : se != null && (X(se) && (se = V(se, Z + (se.key == null || C && C.key === se.key ? "" : ("" + se.key).replace(ne, "$&/") + "/") + Ee)),
            H.push(se)),
            1;
        Ee = 0;
        var at = J === "" ? "." : J + ":";
        if (W(C))
            for (var He = 0; He < C.length; He++)
                J = C[He],
                de = at + ue(J, He),
                Ee += z(J, H, Z, de, se);
        else if (He = w(C),
        typeof He == "function")
            for (C = He.call(C),
            He = 0; !(J = C.next()).done; )
                J = J.value,
                de = at + ue(J, He++),
                Ee += z(J, H, Z, de, se);
        else if (de === "object") {
            if (typeof C.then == "function")
                return z(fe(C), H, Z, J, se);
            throw H = String(C),
            Error("Objects are not valid as a React child (found: " + (H === "[object Object]" ? "object with keys {" + Object.keys(C).join(", ") + "}" : H) + "). If you meant to render a collection of children, use an array instead.")
        }
        return Ee
    }
    function Q(C, H, Z) {
        if (C == null)
            return C;
        var J = []
          , se = 0;
        return z(C, J, "", "", function(de) {
            return H.call(Z, de, se++)
        }),
        J
    }
    function te(C) {
        if (C._status === -1) {
            var H = C._result;
            H = H(),
            H.then(function(Z) {
                (C._status === 0 || C._status === -1) && (C._status = 1,
                C._result = Z)
            }, function(Z) {
                (C._status === 0 || C._status === -1) && (C._status = 2,
                C._result = Z)
            }),
            C._status === -1 && (C._status = 0,
            C._result = H)
        }
        if (C._status === 1)
            return C._result.default;
        throw C._result
    }
    var be = typeof reportError == "function" ? reportError : function(C) {
        if (typeof window == "object" && typeof window.ErrorEvent == "function") {
            var H = new window.ErrorEvent("error",{
                bubbles: !0,
                cancelable: !0,
                message: typeof C == "object" && C !== null && typeof C.message == "string" ? String(C.message) : String(C),
                error: C
            });
            if (!window.dispatchEvent(H))
                return
        } else if (typeof process == "object" && typeof process.emit == "function") {
            process.emit("uncaughtException", C);
            return
        }
        console.error(C)
    }
      , Ne = {
        map: Q,
        forEach: function(C, H, Z) {
            Q(C, function() {
                H.apply(this, arguments)
            }, Z)
        },
        count: function(C) {
            var H = 0;
            return Q(C, function() {
                H++
            }),
            H
        },
        toArray: function(C) {
            return Q(C, function(H) {
                return H
            }) || []
        },
        only: function(C) {
            if (!X(C))
                throw Error("React.Children.only expected to receive a single React element child.");
            return C
        }
    };
    return ie.Activity = y,
    ie.Children = Ne,
    ie.Component = M,
    ie.Fragment = r,
    ie.Profiler = f,
    ie.PureComponent = Y,
    ie.StrictMode = u,
    ie.Suspense = p,
    ie.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = I,
    ie.__COMPILER_RUNTIME = {
        __proto__: null,
        c: function(C) {
            return I.H.useMemoCache(C)
        }
    },
    ie.cache = function(C) {
        return function() {
            return C.apply(null, arguments)
        }
    }
    ,
    ie.cacheSignal = function() {
        return null
    }
    ,
    ie.cloneElement = function(C, H, Z) {
        if (C == null)
            throw Error("The argument must be a React element, but you passed " + C + ".");
        var J = T({}, C.props)
          , se = C.key;
        if (H != null)
            for (de in H.key !== void 0 && (se = "" + H.key),
            H)
                !ye.call(H, de) || de === "key" || de === "__self" || de === "__source" || de === "ref" && H.ref === void 0 || (J[de] = H[de]);
        var de = arguments.length - 2;
        if (de === 1)
            J.children = Z;
        else if (1 < de) {
            for (var Ee = Array(de), at = 0; at < de; at++)
                Ee[at] = arguments[at + 2];
            J.children = Ee
        }
        return Ce(C.type, se, J)
    }
    ,
    ie.createContext = function(C) {
        return C = {
            $$typeof: m,
            _currentValue: C,
            _currentValue2: C,
            _threadCount: 0,
            Provider: null,
            Consumer: null
        },
        C.Provider = C,
        C.Consumer = {
            $$typeof: d,
            _context: C
        },
        C
    }
    ,
    ie.createElement = function(C, H, Z) {
        var J, se = {}, de = null;
        if (H != null)
            for (J in H.key !== void 0 && (de = "" + H.key),
            H)
                ye.call(H, J) && J !== "key" && J !== "__self" && J !== "__source" && (se[J] = H[J]);
        var Ee = arguments.length - 2;
        if (Ee === 1)
            se.children = Z;
        else if (1 < Ee) {
            for (var at = Array(Ee), He = 0; He < Ee; He++)
                at[He] = arguments[He + 2];
            se.children = at
        }
        if (C && C.defaultProps)
            for (J in Ee = C.defaultProps,
            Ee)
                se[J] === void 0 && (se[J] = Ee[J]);
        return Ce(C, de, se)
    }
    ,
    ie.createRef = function() {
        return {
            current: null
        }
    }
    ,
    ie.forwardRef = function(C) {
        return {
            $$typeof: h,
            render: C
        }
    }
    ,
    ie.isValidElement = X,
    ie.lazy = function(C) {
        return {
            $$typeof: b,
            _payload: {
                _status: -1,
                _result: C
            },
            _init: te
        }
    }
    ,
    ie.memo = function(C, H) {
        return {
            $$typeof: x,
            type: C,
            compare: H === void 0 ? null : H
        }
    }
    ,
    ie.startTransition = function(C) {
        var H = I.T
          , Z = {};
        I.T = Z;
        try {
            var J = C()
              , se = I.S;
            se !== null && se(Z, J),
            typeof J == "object" && J !== null && typeof J.then == "function" && J.then(oe, be)
        } catch (de) {
            be(de)
        } finally {
            H !== null && Z.types !== null && (H.types = Z.types),
            I.T = H
        }
    }
    ,
    ie.unstable_useCacheRefresh = function() {
        return I.H.useCacheRefresh()
    }
    ,
    ie.use = function(C) {
        return I.H.use(C)
    }
    ,
    ie.useActionState = function(C, H, Z) {
        return I.H.useActionState(C, H, Z)
    }
    ,
    ie.useCallback = function(C, H) {
        return I.H.useCallback(C, H)
    }
    ,
    ie.useContext = function(C) {
        return I.H.useContext(C)
    }
    ,
    ie.useDebugValue = function() {}
    ,
    ie.useDeferredValue = function(C, H) {
        return I.H.useDeferredValue(C, H)
    }
    ,
    ie.useEffect = function(C, H) {
        return I.H.useEffect(C, H)
    }
    ,
    ie.useEffectEvent = function(C) {
        return I.H.useEffectEvent(C)
    }
    ,
    ie.useId = function() {
        return I.H.useId()
    }
    ,
    ie.useImperativeHandle = function(C, H, Z) {
        return I.H.useImperativeHandle(C, H, Z)
    }
    ,
    ie.useInsertionEffect = function(C, H) {
        return I.H.useInsertionEffect(C, H)
    }
    ,
    ie.useLayoutEffect = function(C, H) {
        return I.H.useLayoutEffect(C, H)
    }
    ,
    ie.useMemo = function(C, H) {
        return I.H.useMemo(C, H)
    }
    ,
    ie.useOptimistic = function(C, H) {
        return I.H.useOptimistic(C, H)
    }
    ,
    ie.useReducer = function(C, H, Z) {
        return I.H.useReducer(C, H, Z)
    }
    ,
    ie.useRef = function(C) {
        return I.H.useRef(C)
    }
    ,
    ie.useState = function(C) {
        return I.H.useState(C)
    }
    ,
    ie.useSyncExternalStore = function(C, H, Z) {
        return I.H.useSyncExternalStore(C, H, Z)
    }
    ,
    ie.useTransition = function() {
        return I.H.useTransition()
    }
    ,
    ie.version = "19.2.4",
    ie
}
var Em;
function $u() {
    return Em || (Em = 1,
    wu.exports = Gy()),
    wu.exports
}
var U = $u();
const Cm = ey(U);
var Su = {
    exports: {}
}
  , Kl = {};
var _m;
function Yy() {
    if (_m)
        return Kl;
    _m = 1;
    var i = Symbol.for("react.transitional.element")
      , l = Symbol.for("react.fragment");
    function r(u, f, d) {
        var m = null;
        if (d !== void 0 && (m = "" + d),
        f.key !== void 0 && (m = "" + f.key),
        "key"in f) {
            d = {};
            for (var h in f)
                h !== "key" && (d[h] = f[h])
        } else
            d = f;
        return f = d.ref,
        {
            $$typeof: i,
            type: u,
            key: m,
            ref: f !== void 0 ? f : null,
            props: d
        }
    }
    return Kl.Fragment = l,
    Kl.jsx = r,
    Kl.jsxs = r,
    Kl
}
var Tm;
function Vy() {
    return Tm || (Tm = 1,
    Su.exports = Yy()),
    Su.exports
}
var o = Vy()
  , ju = {
    exports: {}
}
  , _s = {};
var Am;
function Qy() {
    if (Am)
        return _s;
    Am = 1;
    var i = Symbol.for("react.fragment");
    return _s.Fragment = i,
    _s.jsxDEV = void 0,
    _s
}
var Om;
function Xy() {
    return Om || (Om = 1,
    ju.exports = Qy()),
    ju.exports
}
var Rm = Xy();
class Gg {
    static getFiberFromDOMNode(l) {
        if (!l)
            return null;
        const r = Object.keys(l).find(u => u.startsWith("__reactFiber$") || u.startsWith("__reactInternalInstance$"));
        return r ? l[r] : null
    }
}
const Yg = new WeakMap
  , Vg = new WeakMap
  , Lm = new WeakMap
  , Nu = new WeakMap
  , Mm = new WeakMap
  , Dm = new WeakMap
  , Eu = (i, l) => {
    try {
        Vg.set(i, l);
        const r = Gg.getFiberFromDOMNode(i);
        r && Yg.set(r, l)
    } catch {}
}
  , Ts = (i, l) => {
    if (!i)
        return r => {
            r instanceof HTMLElement && Eu(r, l)
        }
        ;
    if (typeof i == "function") {
        let r = Nu.get(i);
        r || (r = [],
        Nu.set(i, r)),
        r.push(l);
        let u = Lm.get(i);
        return u || (u = f => {
            if (f instanceof HTMLElement) {
                const d = Nu.get(i);
                if (d && d.length > 0) {
                    const m = d.shift();
                    Eu(f, m)
                }
            }
            i(f)
        }
        ,
        Lm.set(i, u)),
        u
    }
    if (i && typeof i == "object" && "current"in i) {
        Dm.set(i, l);
        let r = Mm.get(i);
        return r || (r = u => {
            if (u instanceof HTMLElement) {
                const f = Dm.get(i);
                f && Eu(u, f)
            }
            i.current = u
        }
        ,
        Mm.set(i, r)),
        r
    }
}
;
function Zy() {
    const i = Cm.createElement
      , l = o.jsx
      , r = o.jsxs
      , u = Rm.jsxDEV
      , f = () => {
        const m = new Error;
        return () => m
    }
      , d = m => typeof m == "string";
    Cm.createElement = function(m, h, ...p) {
        if (!d(m) && typeof m != "function")
            return i(m, h, ...p);
        const x = f()
          , b = h ? {
            ...h
        } : {}
          , y = Ts(b.ref, x);
        return y && (b.ref = y),
        i(m, b, ...p)
    }
    ,
    o.jsx = function(m, h, p) {
        if (!d(m) && typeof m != "function")
            return l(m, h, p);
        const x = f()
          , b = h ? {
            ...h
        } : {}
          , y = Ts(b.ref, x);
        return y && (b.ref = y),
        l(m, b, p)
    }
    ,
    o.jsxs = function(m, h, p) {
        if (!d(m) && typeof m != "function")
            return r(m, h, p);
        const x = f()
          , b = h ? {
            ...h
        } : {}
          , y = Ts(b.ref, x);
        return y && (b.ref = y),
        r(m, b, p)
    }
    ,
    u && (Rm.jsxDEV = function(m, h, p, x, b, y) {
        if (!d(m) && typeof m != "function")
            return u(m, h, p, x, b, y);
        const S = f()
          , w = h ? {
            ...h
        } : {}
          , j = Ts(w.ref, S);
        return j && (w.ref = j),
        u(m, w, p, x, b, y)
    }
    )
}
function Ky(i) {
    const l = document.querySelector(i);
    if (!l)
        return null;
    const r = l.tagName.toLowerCase()
      , u = Vg.get(l);
    if (u)
        return {
            element: l,
            tagName: r,
            debugError: u()
        };
    const f = Gg.getFiberFromDOMNode(l);
    if (f) {
        const d = Yg.get(f);
        if (d)
            return {
                element: l,
                tagName: r,
                debugError: d()
            }
    }
    return null
}
Zy();
function Fy() {
    const i = new WeakMap
      , l = new $a(window.parent);
    return l.on("get-element-source", async ({selector: r}) => {
        const u = Ky(r);
        if (!u)
            return null;
        const {element: f, tagName: d, debugError: m} = u;
        if (i.has(f))
            return i.get(f);
        const h = await Wl(m, 10, d);
        if (!h)
            return null;
        const x = {
            ...h.sourceContext.filter(b => !b.file.includes("node_modules"))[0],
            domInfo: {
                tagName: f.tagName,
                textContent: f.textContent.slice(0, 300)
            }
        };
        return i.set(f, x),
        x
    }
    ),
    () => {
        l.destroy()
    }
}
const Jy = !0;
console.log("Is preview build:", Jy);
async function $y() {
    Px(),
    Cy(),
    Hy(),
    Ty(),
    ky(),
    Fy()
}
$y();
const Wy = "phc_V7JMHB0fVJGRu8UHyrsj6pSL1BS76P5zD8qCi7lrTTV"
  , Je = {
    colors: {
        text: "#5D5D5D",
        white: "#FFFFFF",
        border: "rgba(0, 10, 36, 0.08)"
    },
    font: {
        family: '"Geist"',
        weight: "600",
        size: {
            normal: "14px",
            button: "18px"
        },
        lineHeight: "20px"
    },
    button: {
        gradient: "linear-gradient(180deg, #A797FF 0%, #7057FF 100%)"
    },
    shadow: "0px 8px 12px 0px rgba(9, 10, 20, 0.06)",
    zIndex: `${Number.MAX_SAFE_INTEGER}`
}
  , zm = {
    close: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2D303D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>')}`,
    generate: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" fill="none" width="16" height="16" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M4.87 4.94c.227-.71 1.21-.723 1.456-.02l1.177 3.378 3.101 1.013c.708.231.714 1.216.01 1.455l-3.183 1.082-1.105 3.17c-.245.704-1.23.69-1.455-.02l-.989-3.107-3.367-1.203c-.702-.25-.68-1.234.04-1.455l3.282-1.016 1.043-3.277Z" fill="#FFF"/><path fill-rule="evenodd" d="M12.238 1.3c.167-.667 1.1-.667 1.266 0l.388 1.551 1.55.388c.666.166.667 1.1 0 1.266l-1.55.388-.388 1.55c-.167.666-1.1.667-1.266 0l-.388-1.55-1.55-.388c-.667-.166-.667-1.1 0-1.266l1.55-.388.388-1.551Z" fill="#FFF"/></svg>')}`
}
  
  , Um = {
    en: {
        prefix: "This Website is Made with",
        suffix: ". You can also get one like this in minutes",
        button: "Get one for FREE"
    },
    zh: {
        prefix: "本网站来自",
        suffix: "你也可以在几分钟内拥有同样的页面",
        button: "立即免费拥有"
    }
}
  , Iy = () => navigator.language?.toLowerCase().startsWith("zh") ?? !1
  , Cu = () => Iy() ? Um.zh : Um.en
  , Py = () => window.innerWidth > 768 && !("ontouchstart"in window)
  , ev = () => {
    const i = window.location.hostname;
    
}
;
function tv() {
    if (window.posthog)
        return;
    const i = document.createElement("script");
    i.src = Il.posthogCDN,
    i.async = !0,
    i.onload = () => {
        window.posthog?.init(Wy, {
            api_host: "https://us.i.posthog.com",
            autocapture: !1,
            capture_pageview: !1,
            capture_pageleave: !1,
            disable_session_recording: !0,
            disable_scroll_properties: !0,
            capture_performance: {
                web_vitals: !1
            },
            rageclick: !1,
            loaded: function(l) {
                l.sessionRecording && l.sessionRecording.stopRecording()
            }
        })
    }
    ,
    document.head.appendChild(i)
}
function qm(i, l) {
    window.posthog?.capture(i, {
        ...l,
        version: 2
    })
}
function Yt(i, l) {
    Object.assign(i.style, l)
}
function _u(i, l="0") {
    Yt(i, {
        color: Je.colors.text,
        fontFamily: Je.font.family,
        fontSize: Je.font.size.normal,
        lineHeight: Je.font.lineHeight,
        fontWeight: Je.font.weight,
        whiteSpace: "nowrap",
        marginRight: l
    })
}
function As(i, l="row") {
    Yt(i, {
        display: "flex",
        flexDirection: l,
        alignItems: "center",
        justifyContent: "center"
    })
}
function nv() {
    if (ev())
        return;
    const i = 
      , l = "cc372110-ccb4-40fa-8d9a-04a03a6c45ae";
    async function r(w) {
        try {
            return !(await (await fetch(`${i}?projectId=${w}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json"
                }
            })).json()).data.is_free
        } catch {
            return !0
        }
    }
   
    function d() {
        const w = document.createElement("div");
        w.id = "close-button",
        Yt(w, {
            position: "absolute",
            top: "-12px",
            right: "-12px",
            width: "32px",
            height: "32px",
            backgroundColor: Je.colors.white,
            borderRadius: "50%",
            borderStyle: "solid",
            borderWidth: "1px",
            borderColor: Je.colors.border,
            cursor: "pointer",
            boxShadow: Je.shadow
        }),
        As(w);
        const j = document.createElement("img");
        return j.src = zm.close,
        Yt(j, {
            width: "24px",
            height: "24px"
        }),
        w.appendChild(j),
        w.addEventListener("click", T => {
            T.stopPropagation(),
            qm("watermark_close_button_click"),
            document.getElementById("watermark")?.remove()
        }
        ),
        w
    }
    function m(w) {
        const j = document.createElement("div");
        j.id = "generate-button",
        Yt(j, {
            padding: w ? "8px 16px" : "10px 20px",
            background: Je.button.gradient,
            borderRadius: "999px",
            border: "none",
            gap: "6px",
            cursor: "pointer",
            marginLeft: w ? "12px" : "0",
            whiteSpace: "nowrap",
            width: w ? "auto" : "100%"
        }),
        As(j);
        const T = document.createElement("img");
        T.src = zm.generate,
        Yt(T, {
            width: "16px",
            height: "16px",
            flexShrink: "0"
        });
        const N = document.createElement("span");
        return N.textContent = Cu().button,
        Yt(N, {
            color: Je.colors.white,
            fontFamily: Je.font.family,
            fontSize: Je.font.size.button,
            fontWeight: Je.font.weight,
            lineHeight: Je.font.lineHeight
        }),
        j.append(T, N),
        j.addEventListener("click", M => {
            M.stopPropagation(),
            f("watermark_create_button_click")
        }
        ),
        j
    }
    function h() {
        const w = document.createElement("img");
        return w.src = Il.watermarkLogo,
        Yt(w, {
            width: "92px",
            height: "auto",
            paddingLeft: "8px",
            flexShrink: "0"
        }),
        w
    }
    function p(w) {
        const j = Cu()
          , T = document.createElement("div");
        T.textContent = j.prefix,
        _u(T);
        const N = h()
          , M = document.createElement("div");
        M.textContent = j.suffix,
        _u(M, "12px"),
        w.append(T, N, M, m(!0))
    }
    function x(w, j) {
        const T = document.createElement("div");
        return T.textContent = w,
        _u(T),
        j && Yt(T, j),
        T
    }
    function b(w) {
        const {prefix: j, suffix: T} = Cu()
          , [N,M] = T.startsWith(".") ? [".", T.slice(1).trim()] : ["", T]
          , k = document.createElement("div");
        As(k),
        k.style.marginBottom = "4px",
        k.append(x(j, {
            marginRight: "6px"
        }), h(), ...N ? [x(N)] : []),
        w.append(k, x(M, {
            textAlign: "center",
            marginBottom: "12px"
        }), m(!1))
    }
    function y() {
        const w = Py()
          , j = document.createElement("div");
        return j.id = "watermark",
        Yt(j, {
            zIndex: Je.zIndex,
            position: "fixed",
            bottom: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            width: w ? "fit-content" : "calc(100% - 32px)",
            maxWidth: w ? "none" : "100%",
            backgroundColor: Je.colors.white,
            borderStyle: "solid",
            borderWidth: "1px",
            borderRadius: w ? "999px" : "36px",
            borderColor: Je.colors.border,
            padding: w ? "12px 20px" : "16px",
            boxShadow: Je.shadow,
            cursor: "pointer"
        }),
        As(j, w ? "row" : "column"),
        j.appendChild(d()),
        w ? p(j) : b(j),
        j.addEventListener("click", T => {
            T.target.closest("#generate-button, #close-button") || f("watermark_create_button_click")
        }
        ),
        j
    }
    function S(w) {
        const j = document.getElementById("watermark");
        !j && !w ? (document.body.appendChild(y()),
        u(),
        tv()) : w && j && j.remove()
    }
    r(l).then(S)
}
nv();
const le = i => typeof i == "string"
  , Fl = () => {
    let i, l;
    const r = new Promise( (u, f) => {
        i = u,
        l = f
    }
    );
    return r.resolve = i,
    r.reject = l,
    r
}
  , Hm = i => i == null ? "" : "" + i
  , av = (i, l, r) => {
    i.forEach(u => {
        l[u] && (r[u] = l[u])
    }
    )
}
  , lv = /###/g
  , Bm = i => i && i.indexOf("###") > -1 ? i.replace(lv, ".") : i
  , km = i => !i || le(i)
  , ei = (i, l, r) => {
    const u = le(l) ? l.split(".") : l;
    let f = 0;
    for (; f < u.length - 1; ) {
        if (km(i))
            return {};
        const d = Bm(u[f]);
        !i[d] && r && (i[d] = new r),
        Object.prototype.hasOwnProperty.call(i, d) ? i = i[d] : i = {},
        ++f
    }
    return km(i) ? {} : {
        obj: i,
        k: Bm(u[f])
    }
}
  , Gm = (i, l, r) => {
    const {obj: u, k: f} = ei(i, l, Object);
    if (u !== void 0 || l.length === 1) {
        u[f] = r;
        return
    }
    let d = l[l.length - 1]
      , m = l.slice(0, l.length - 1)
      , h = ei(i, m, Object);
    for (; h.obj === void 0 && m.length; )
        d = `${m[m.length - 1]}.${d}`,
        m = m.slice(0, m.length - 1),
        h = ei(i, m, Object),
        h?.obj && typeof h.obj[`${h.k}.${d}`] < "u" && (h.obj = void 0);
    h.obj[`${h.k}.${d}`] = r
}
  , iv = (i, l, r, u) => {
    const {obj: f, k: d} = ei(i, l, Object);
    f[d] = f[d] || [],
    f[d].push(r)
}
  , Us = (i, l) => {
    const {obj: r, k: u} = ei(i, l);
    if (r && Object.prototype.hasOwnProperty.call(r, u))
        return r[u]
}
  , sv = (i, l, r) => {
    const u = Us(i, r);
    return u !== void 0 ? u : Us(l, r)
}
  , Qg = (i, l, r) => {
    for (const u in l)
        u !== "__proto__" && u !== "constructor" && (u in i ? le(i[u]) || i[u]instanceof String || le(l[u]) || l[u]instanceof String ? r && (i[u] = l[u]) : Qg(i[u], l[u], r) : i[u] = l[u]);
    return i
}
  , Qa = i => i.replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, "\\$&");
var rv = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
    "/": "&#x2F;"
};
const ov = i => le(i) ? i.replace(/[&<>"'\/]/g, l => rv[l]) : i;
class uv {
    constructor(l) {
        this.capacity = l,
        this.regExpMap = new Map,
        this.regExpQueue = []
    }
    getRegExp(l) {
        const r = this.regExpMap.get(l);
        if (r !== void 0)
            return r;
        const u = new RegExp(l);
        return this.regExpQueue.length === this.capacity && this.regExpMap.delete(this.regExpQueue.shift()),
        this.regExpMap.set(l, u),
        this.regExpQueue.push(l),
        u
    }
}
const cv = [" ", ",", "?", "!", ";"]
  , fv = new uv(20)
  , dv = (i, l, r) => {
    l = l || "",
    r = r || "";
    const u = cv.filter(m => l.indexOf(m) < 0 && r.indexOf(m) < 0);
    if (u.length === 0)
        return !0;
    const f = fv.getRegExp(`(${u.map(m => m === "?" ? "\\?" : m).join("|")})`);
    let d = !f.test(i);
    if (!d) {
        const m = i.indexOf(r);
        m > 0 && !f.test(i.substring(0, m)) && (d = !0)
    }
    return d
}
  , Hu = (i, l, r=".") => {
    if (!i)
        return;
    if (i[l])
        return Object.prototype.hasOwnProperty.call(i, l) ? i[l] : void 0;
    const u = l.split(r);
    let f = i;
    for (let d = 0; d < u.length; ) {
        if (!f || typeof f != "object")
            return;
        let m, h = "";
        for (let p = d; p < u.length; ++p)
            if (p !== d && (h += r),
            h += u[p],
            m = f[h],
            m !== void 0) {
                if (["string", "number", "boolean"].indexOf(typeof m) > -1 && p < u.length - 1)
                    continue;
                d += p - d + 1;
                break
            }
        f = m
    }
    return f
}
  , ti = i => i?.replace("_", "-")
  , hv = {
    type: "logger",
    log(i) {
        this.output("log", i)
    },
    warn(i) {
        this.output("warn", i)
    },
    error(i) {
        this.output("error", i)
    },
    output(i, l) {
        console?.[i]?.apply?.(console, l)
    }
};
class qs {
    constructor(l, r={}) {
        this.init(l, r)
    }
    init(l, r={}) {
        this.prefix = r.prefix || "i18next:",
        this.logger = l || hv,
        this.options = r,
        this.debug = r.debug
    }
    log(...l) {
        return this.forward(l, "log", "", !0)
    }
    warn(...l) {
        return this.forward(l, "warn", "", !0)
    }
    error(...l) {
        return this.forward(l, "error", "")
    }
    deprecate(...l) {
        return this.forward(l, "warn", "WARNING DEPRECATED: ", !0)
    }
    forward(l, r, u, f) {
        return f && !this.debug ? null : (le(l[0]) && (l[0] = `${u}${this.prefix} ${l[0]}`),
        this.logger[r](l))
    }
    create(l) {
        return new qs(this.logger,{
            prefix: `${this.prefix}:${l}:`,
            ...this.options
        })
    }
    clone(l) {
        return l = l || this.options,
        l.prefix = l.prefix || this.prefix,
        new qs(this.logger,l)
    }
}
var Vt = new qs;
class Gs {
    constructor() {
        this.observers = {}
    }
    on(l, r) {
        return l.split(" ").forEach(u => {
            this.observers[u] || (this.observers[u] = new Map);
            const f = this.observers[u].get(r) || 0;
            this.observers[u].set(r, f + 1)
        }
        ),
        this
    }
    off(l, r) {
        if (this.observers[l]) {
            if (!r) {
                delete this.observers[l];
                return
            }
            this.observers[l].delete(r)
        }
    }
    emit(l, ...r) {
        this.observers[l] && Array.from(this.observers[l].entries()).forEach( ([f,d]) => {
            for (let m = 0; m < d; m++)
                f(...r)
        }
        ),
        this.observers["*"] && Array.from(this.observers["*"].entries()).forEach( ([f,d]) => {
            for (let m = 0; m < d; m++)
                f.apply(f, [l, ...r])
        }
        )
    }
}
class Ym extends Gs {
    constructor(l, r={
        ns: ["translation"],
        defaultNS: "translation"
    }) {
        super(),
        this.data = l || {},
        this.options = r,
        this.options.keySeparator === void 0 && (this.options.keySeparator = "."),
        this.options.ignoreJSONStructure === void 0 && (this.options.ignoreJSONStructure = !0)
    }
    addNamespaces(l) {
        this.options.ns.indexOf(l) < 0 && this.options.ns.push(l)
    }
    removeNamespaces(l) {
        const r = this.options.ns.indexOf(l);
        r > -1 && this.options.ns.splice(r, 1)
    }
    getResource(l, r, u, f={}) {
        const d = f.keySeparator !== void 0 ? f.keySeparator : this.options.keySeparator
          , m = f.ignoreJSONStructure !== void 0 ? f.ignoreJSONStructure : this.options.ignoreJSONStructure;
        let h;
        l.indexOf(".") > -1 ? h = l.split(".") : (h = [l, r],
        u && (Array.isArray(u) ? h.push(...u) : le(u) && d ? h.push(...u.split(d)) : h.push(u)));
        const p = Us(this.data, h);
        return !p && !r && !u && l.indexOf(".") > -1 && (l = h[0],
        r = h[1],
        u = h.slice(2).join(".")),
        p || !m || !le(u) ? p : Hu(this.data?.[l]?.[r], u, d)
    }
    addResource(l, r, u, f, d={
        silent: !1
    }) {
        const m = d.keySeparator !== void 0 ? d.keySeparator : this.options.keySeparator;
        let h = [l, r];
        u && (h = h.concat(m ? u.split(m) : u)),
        l.indexOf(".") > -1 && (h = l.split("."),
        f = r,
        r = h[1]),
        this.addNamespaces(r),
        Gm(this.data, h, f),
        d.silent || this.emit("added", l, r, u, f)
    }
    addResources(l, r, u, f={
        silent: !1
    }) {
        for (const d in u)
            (le(u[d]) || Array.isArray(u[d])) && this.addResource(l, r, d, u[d], {
                silent: !0
            });
        f.silent || this.emit("added", l, r, u)
    }
    addResourceBundle(l, r, u, f, d, m={
        silent: !1,
        skipCopy: !1
    }) {
        let h = [l, r];
        l.indexOf(".") > -1 && (h = l.split("."),
        f = u,
        u = r,
        r = h[1]),
        this.addNamespaces(r);
        let p = Us(this.data, h) || {};
        m.skipCopy || (u = JSON.parse(JSON.stringify(u))),
        f ? Qg(p, u, d) : p = {
            ...p,
            ...u
        },
        Gm(this.data, h, p),
        m.silent || this.emit("added", l, r, u)
    }
    removeResourceBundle(l, r) {
        this.hasResourceBundle(l, r) && delete this.data[l][r],
        this.removeNamespaces(r),
        this.emit("removed", l, r)
    }
    hasResourceBundle(l, r) {
        return this.getResource(l, r) !== void 0
    }
    getResourceBundle(l, r) {
        return r || (r = this.options.defaultNS),
        this.getResource(l, r)
    }
    getDataByLanguage(l) {
        return this.data[l]
    }
    hasLanguageSomeTranslations(l) {
        const r = this.getDataByLanguage(l);
        return !!(r && Object.keys(r) || []).find(f => r[f] && Object.keys(r[f]).length > 0)
    }
    toJSON() {
        return this.data
    }
}
var Xg = {
    processors: {},
    addPostProcessor(i) {
        this.processors[i.name] = i
    },
    handle(i, l, r, u, f) {
        return i.forEach(d => {
            l = this.processors[d]?.process(l, r, u, f) ?? l
        }
        ),
        l
    }
};
const Zg = Symbol("i18next/PATH_KEY");
function mv() {
    const i = []
      , l = Object.create(null);
    let r;
    return l.get = (u, f) => (r?.revoke?.(),
    f === Zg ? i : (i.push(f),
    r = Proxy.revocable(u, l),
    r.proxy)),
    Proxy.revocable(Object.create(null), l).proxy
}
function Bu(i, l) {
    const {[Zg]: r} = i(mv());
    return r.join(l?.keySeparator ?? ".")
}
const Vm = {}
  , Qm = i => !le(i) && typeof i != "boolean" && typeof i != "number";
class Hs extends Gs {
    constructor(l, r={}) {
        super(),
        av(["resourceStore", "languageUtils", "pluralResolver", "interpolator", "backendConnector", "i18nFormat", "utils"], l, this),
        this.options = r,
        this.options.keySeparator === void 0 && (this.options.keySeparator = "."),
        this.logger = Vt.create("translator")
    }
    changeLanguage(l) {
        l && (this.language = l)
    }
    exists(l, r={
        interpolation: {}
    }) {
        const u = {
            ...r
        };
        return l == null ? !1 : this.resolve(l, u)?.res !== void 0
    }
    extractFromKey(l, r) {
        let u = r.nsSeparator !== void 0 ? r.nsSeparator : this.options.nsSeparator;
        u === void 0 && (u = ":");
        const f = r.keySeparator !== void 0 ? r.keySeparator : this.options.keySeparator;
        let d = r.ns || this.options.defaultNS || [];
        const m = u && l.indexOf(u) > -1
          , h = !this.options.userDefinedKeySeparator && !r.keySeparator && !this.options.userDefinedNsSeparator && !r.nsSeparator && !dv(l, u, f);
        if (m && !h) {
            const p = l.match(this.interpolator.nestingRegexp);
            if (p && p.length > 0)
                return {
                    key: l,
                    namespaces: le(d) ? [d] : d
                };
            const x = l.split(u);
            (u !== f || u === f && this.options.ns.indexOf(x[0]) > -1) && (d = x.shift()),
            l = x.join(f)
        }
        return {
            key: l,
            namespaces: le(d) ? [d] : d
        }
    }
    translate(l, r, u) {
        let f = typeof r == "object" ? {
            ...r
        } : r;
        if (typeof f != "object" && this.options.overloadTranslationOptionHandler && (f = this.options.overloadTranslationOptionHandler(arguments)),
        typeof options == "object" && (f = {
            ...f
        }),
        f || (f = {}),
        l == null)
            return "";
        typeof l == "function" && (l = Bu(l, f)),
        Array.isArray(l) || (l = [String(l)]);
        const d = f.returnDetails !== void 0 ? f.returnDetails : this.options.returnDetails
          , m = f.keySeparator !== void 0 ? f.keySeparator : this.options.keySeparator
          , {key: h, namespaces: p} = this.extractFromKey(l[l.length - 1], f)
          , x = p[p.length - 1];
        let b = f.nsSeparator !== void 0 ? f.nsSeparator : this.options.nsSeparator;
        b === void 0 && (b = ":");
        const y = f.lng || this.language
          , S = f.appendNamespaceToCIMode || this.options.appendNamespaceToCIMode;
        if (y?.toLowerCase() === "cimode")
            return S ? d ? {
                res: `${x}${b}${h}`,
                usedKey: h,
                exactUsedKey: h,
                usedLng: y,
                usedNS: x,
                usedParams: this.getUsedParamsDetails(f)
            } : `${x}${b}${h}` : d ? {
                res: h,
                usedKey: h,
                exactUsedKey: h,
                usedLng: y,
                usedNS: x,
                usedParams: this.getUsedParamsDetails(f)
            } : h;
        const w = this.resolve(l, f);
        let j = w?.res;
        const T = w?.usedKey || h
          , N = w?.exactUsedKey || h
          , M = ["[object Number]", "[object Function]", "[object RegExp]"]
          , k = f.joinArrays !== void 0 ? f.joinArrays : this.options.joinArrays
          , Y = !this.i18nFormat || this.i18nFormat.handleAsObject
          , F = f.count !== void 0 && !le(f.count)
          , W = Hs.hasDefaultValue(f)
          , oe = F ? this.pluralResolver.getSuffix(y, f.count, f) : ""
          , I = f.ordinal && F ? this.pluralResolver.getSuffix(y, f.count, {
            ordinal: !1
        }) : ""
          , ye = F && !f.ordinal && f.count === 0
          , Ce = ye && f[`defaultValue${this.options.pluralSeparator}zero`] || f[`defaultValue${oe}`] || f[`defaultValue${I}`] || f.defaultValue;
        let V = j;
        Y && !j && W && (V = Ce);
        const X = Qm(V)
          , K = Object.prototype.toString.apply(V);
        if (Y && V && X && M.indexOf(K) < 0 && !(le(k) && Array.isArray(V))) {
            if (!f.returnObjects && !this.options.returnObjects) {
                this.options.returnedObjectHandler || this.logger.warn("accessing an object - but returnObjects options is not enabled!");
                const ne = this.options.returnedObjectHandler ? this.options.returnedObjectHandler(T, V, {
                    ...f,
                    ns: p
                }) : `key '${h} (${this.language})' returned an object instead of string.`;
                return d ? (w.res = ne,
                w.usedParams = this.getUsedParamsDetails(f),
                w) : ne
            }
            if (m) {
                const ne = Array.isArray(V)
                  , ue = ne ? [] : {}
                  , fe = ne ? N : T;
                for (const z in V)
                    if (Object.prototype.hasOwnProperty.call(V, z)) {
                        const Q = `${fe}${m}${z}`;
                        W && !j ? ue[z] = this.translate(Q, {
                            ...f,
                            defaultValue: Qm(Ce) ? Ce[z] : void 0,
                            joinArrays: !1,
                            ns: p
                        }) : ue[z] = this.translate(Q, {
                            ...f,
                            joinArrays: !1,
                            ns: p
                        }),
                        ue[z] === Q && (ue[z] = V[z])
                    }
                j = ue
            }
        } else if (Y && le(k) && Array.isArray(j))
            j = j.join(k),
            j && (j = this.extendTranslation(j, l, f, u));
        else {
            let ne = !1
              , ue = !1;
            !this.isValidLookup(j) && W && (ne = !0,
            j = Ce),
            this.isValidLookup(j) || (ue = !0,
            j = h);
            const z = (f.missingKeyNoValueFallbackToKey || this.options.missingKeyNoValueFallbackToKey) && ue ? void 0 : j
              , Q = W && Ce !== j && this.options.updateMissing;
            if (ue || ne || Q) {
                if (this.logger.log(Q ? "updateKey" : "missingKey", y, x, h, Q ? Ce : j),
                m) {
                    const C = this.resolve(h, {
                        ...f,
                        keySeparator: !1
                    });
                    C && C.res && this.logger.warn("Seems the loaded translations were in flat JSON format instead of nested. Either set keySeparator: false on init or make sure your translations are published in nested format.")
                }
                let te = [];
                const be = this.languageUtils.getFallbackCodes(this.options.fallbackLng, f.lng || this.language);
                if (this.options.saveMissingTo === "fallback" && be && be[0])
                    for (let C = 0; C < be.length; C++)
                        te.push(be[C]);
                else
                    this.options.saveMissingTo === "all" ? te = this.languageUtils.toResolveHierarchy(f.lng || this.language) : te.push(f.lng || this.language);
                const Ne = (C, H, Z) => {
                    const J = W && Z !== j ? Z : z;
                    this.options.missingKeyHandler ? this.options.missingKeyHandler(C, x, H, J, Q, f) : this.backendConnector?.saveMissing && this.backendConnector.saveMissing(C, x, H, J, Q, f),
                    this.emit("missingKey", C, x, H, j)
                }
                ;
                this.options.saveMissing && (this.options.saveMissingPlurals && F ? te.forEach(C => {
                    const H = this.pluralResolver.getSuffixes(C, f);
                    ye && f[`defaultValue${this.options.pluralSeparator}zero`] && H.indexOf(`${this.options.pluralSeparator}zero`) < 0 && H.push(`${this.options.pluralSeparator}zero`),
                    H.forEach(Z => {
                        Ne([C], h + Z, f[`defaultValue${Z}`] || Ce)
                    }
                    )
                }
                ) : Ne(te, h, Ce))
            }
            j = this.extendTranslation(j, l, f, w, u),
            ue && j === h && this.options.appendNamespaceToMissingKey && (j = `${x}${b}${h}`),
            (ue || ne) && this.options.parseMissingKeyHandler && (j = this.options.parseMissingKeyHandler(this.options.appendNamespaceToMissingKey ? `${x}${b}${h}` : h, ne ? j : void 0, f))
        }
        return d ? (w.res = j,
        w.usedParams = this.getUsedParamsDetails(f),
        w) : j
    }
    extendTranslation(l, r, u, f, d) {
        if (this.i18nFormat?.parse)
            l = this.i18nFormat.parse(l, {
                ...this.options.interpolation.defaultVariables,
                ...u
            }, u.lng || this.language || f.usedLng, f.usedNS, f.usedKey, {
                resolved: f
            });
        else if (!u.skipInterpolation) {
            u.interpolation && this.interpolator.init({
                ...u,
                interpolation: {
                    ...this.options.interpolation,
                    ...u.interpolation
                }
            });
            const p = le(l) && (u?.interpolation?.skipOnVariables !== void 0 ? u.interpolation.skipOnVariables : this.options.interpolation.skipOnVariables);
            let x;
            if (p) {
                const y = l.match(this.interpolator.nestingRegexp);
                x = y && y.length
            }
            let b = u.replace && !le(u.replace) ? u.replace : u;
            if (this.options.interpolation.defaultVariables && (b = {
                ...this.options.interpolation.defaultVariables,
                ...b
            }),
            l = this.interpolator.interpolate(l, b, u.lng || this.language || f.usedLng, u),
            p) {
                const y = l.match(this.interpolator.nestingRegexp)
                  , S = y && y.length;
                x < S && (u.nest = !1)
            }
            !u.lng && f && f.res && (u.lng = this.language || f.usedLng),
            u.nest !== !1 && (l = this.interpolator.nest(l, (...y) => d?.[0] === y[0] && !u.context ? (this.logger.warn(`It seems you are nesting recursively key: ${y[0]} in key: ${r[0]}`),
            null) : this.translate(...y, r), u)),
            u.interpolation && this.interpolator.reset()
        }
        const m = u.postProcess || this.options.postProcess
          , h = le(m) ? [m] : m;
        return l != null && h?.length && u.applyPostProcessor !== !1 && (l = Xg.handle(h, l, r, this.options && this.options.postProcessPassResolved ? {
            i18nResolved: {
                ...f,
                usedParams: this.getUsedParamsDetails(u)
            },
            ...u
        } : u, this)),
        l
    }
    resolve(l, r={}) {
        let u, f, d, m, h;
        return le(l) && (l = [l]),
        l.forEach(p => {
            if (this.isValidLookup(u))
                return;
            const x = this.extractFromKey(p, r)
              , b = x.key;
            f = b;
            let y = x.namespaces;
            this.options.fallbackNS && (y = y.concat(this.options.fallbackNS));
            const S = r.count !== void 0 && !le(r.count)
              , w = S && !r.ordinal && r.count === 0
              , j = r.context !== void 0 && (le(r.context) || typeof r.context == "number") && r.context !== ""
              , T = r.lngs ? r.lngs : this.languageUtils.toResolveHierarchy(r.lng || this.language, r.fallbackLng);
            y.forEach(N => {
                this.isValidLookup(u) || (h = N,
                !Vm[`${T[0]}-${N}`] && this.utils?.hasLoadedNamespace && !this.utils?.hasLoadedNamespace(h) && (Vm[`${T[0]}-${N}`] = !0,
                this.logger.warn(`key "${f}" for languages "${T.join(", ")}" won't get resolved as namespace "${h}" was not yet loaded`, "This means something IS WRONG in your setup. You access the t function before i18next.init / i18next.loadNamespace / i18next.changeLanguage was done. Wait for the callback or Promise to resolve before accessing it!!!")),
                T.forEach(M => {
                    if (this.isValidLookup(u))
                        return;
                    m = M;
                    const k = [b];
                    if (this.i18nFormat?.addLookupKeys)
                        this.i18nFormat.addLookupKeys(k, b, M, N, r);
                    else {
                        let F;
                        S && (F = this.pluralResolver.getSuffix(M, r.count, r));
                        const W = `${this.options.pluralSeparator}zero`
                          , oe = `${this.options.pluralSeparator}ordinal${this.options.pluralSeparator}`;
                        if (S && (r.ordinal && F.indexOf(oe) === 0 && k.push(b + F.replace(oe, this.options.pluralSeparator)),
                        k.push(b + F),
                        w && k.push(b + W)),
                        j) {
                            const I = `${b}${this.options.contextSeparator || "_"}${r.context}`;
                            k.push(I),
                            S && (r.ordinal && F.indexOf(oe) === 0 && k.push(I + F.replace(oe, this.options.pluralSeparator)),
                            k.push(I + F),
                            w && k.push(I + W))
                        }
                    }
                    let Y;
                    for (; Y = k.pop(); )
                        this.isValidLookup(u) || (d = Y,
                        u = this.getResource(M, N, Y, r))
                }
                ))
            }
            )
        }
        ),
        {
            res: u,
            usedKey: f,
            exactUsedKey: d,
            usedLng: m,
            usedNS: h
        }
    }
    isValidLookup(l) {
        return l !== void 0 && !(!this.options.returnNull && l === null) && !(!this.options.returnEmptyString && l === "")
    }
    getResource(l, r, u, f={}) {
        return this.i18nFormat?.getResource ? this.i18nFormat.getResource(l, r, u, f) : this.resourceStore.getResource(l, r, u, f)
    }
    getUsedParamsDetails(l={}) {
        const r = ["defaultValue", "ordinal", "context", "replace", "lng", "lngs", "fallbackLng", "ns", "keySeparator", "nsSeparator", "returnObjects", "returnDetails", "joinArrays", "postProcess", "interpolation"]
          , u = l.replace && !le(l.replace);
        let f = u ? l.replace : l;
        if (u && typeof l.count < "u" && (f.count = l.count),
        this.options.interpolation.defaultVariables && (f = {
            ...this.options.interpolation.defaultVariables,
            ...f
        }),
        !u) {
            f = {
                ...f
            };
            for (const d of r)
                delete f[d]
        }
        return f
    }
    static hasDefaultValue(l) {
        const r = "defaultValue";
        for (const u in l)
            if (Object.prototype.hasOwnProperty.call(l, u) && r === u.substring(0, r.length) && l[u] !== void 0)
                return !0;
        return !1
    }
}
class Xm {
    constructor(l) {
        this.options = l,
        this.supportedLngs = this.options.supportedLngs || !1,
        this.logger = Vt.create("languageUtils")
    }
    getScriptPartFromCode(l) {
        if (l = ti(l),
        !l || l.indexOf("-") < 0)
            return null;
        const r = l.split("-");
        return r.length === 2 || (r.pop(),
        r[r.length - 1].toLowerCase() === "x") ? null : this.formatLanguageCode(r.join("-"))
    }
    getLanguagePartFromCode(l) {
        if (l = ti(l),
        !l || l.indexOf("-") < 0)
            return l;
        const r = l.split("-");
        return this.formatLanguageCode(r[0])
    }
    formatLanguageCode(l) {
        if (le(l) && l.indexOf("-") > -1) {
            let r;
            try {
                r = Intl.getCanonicalLocales(l)[0]
            } catch {}
            return r && this.options.lowerCaseLng && (r = r.toLowerCase()),
            r || (this.options.lowerCaseLng ? l.toLowerCase() : l)
        }
        return this.options.cleanCode || this.options.lowerCaseLng ? l.toLowerCase() : l
    }
    isSupportedCode(l) {
        return (this.options.load === "languageOnly" || this.options.nonExplicitSupportedLngs) && (l = this.getLanguagePartFromCode(l)),
        !this.supportedLngs || !this.supportedLngs.length || this.supportedLngs.indexOf(l) > -1
    }
    getBestMatchFromCodes(l) {
        if (!l)
            return null;
        let r;
        return l.forEach(u => {
            if (r)
                return;
            const f = this.formatLanguageCode(u);
            (!this.options.supportedLngs || this.isSupportedCode(f)) && (r = f)
        }
        ),
        !r && this.options.supportedLngs && l.forEach(u => {
            if (r)
                return;
            const f = this.getScriptPartFromCode(u);
            if (this.isSupportedCode(f))
                return r = f;
            const d = this.getLanguagePartFromCode(u);
            if (this.isSupportedCode(d))
                return r = d;
            r = this.options.supportedLngs.find(m => {
                if (m === d)
                    return m;
                if (!(m.indexOf("-") < 0 && d.indexOf("-") < 0) && (m.indexOf("-") > 0 && d.indexOf("-") < 0 && m.substring(0, m.indexOf("-")) === d || m.indexOf(d) === 0 && d.length > 1))
                    return m
            }
            )
        }
        ),
        r || (r = this.getFallbackCodes(this.options.fallbackLng)[0]),
        r
    }
    getFallbackCodes(l, r) {
        if (!l)
            return [];
        if (typeof l == "function" && (l = l(r)),
        le(l) && (l = [l]),
        Array.isArray(l))
            return l;
        if (!r)
            return l.default || [];
        let u = l[r];
        return u || (u = l[this.getScriptPartFromCode(r)]),
        u || (u = l[this.formatLanguageCode(r)]),
        u || (u = l[this.getLanguagePartFromCode(r)]),
        u || (u = l.default),
        u || []
    }
    toResolveHierarchy(l, r) {
        const u = this.getFallbackCodes((r === !1 ? [] : r) || this.options.fallbackLng || [], l)
          , f = []
          , d = m => {
            m && (this.isSupportedCode(m) ? f.push(m) : this.logger.warn(`rejecting language code not found in supportedLngs: ${m}`))
        }
        ;
        return le(l) && (l.indexOf("-") > -1 || l.indexOf("_") > -1) ? (this.options.load !== "languageOnly" && d(this.formatLanguageCode(l)),
        this.options.load !== "languageOnly" && this.options.load !== "currentOnly" && d(this.getScriptPartFromCode(l)),
        this.options.load !== "currentOnly" && d(this.getLanguagePartFromCode(l))) : le(l) && d(this.formatLanguageCode(l)),
        u.forEach(m => {
            f.indexOf(m) < 0 && d(this.formatLanguageCode(m))
        }
        ),
        f
    }
}
const Zm = {
    zero: 0,
    one: 1,
    two: 2,
    few: 3,
    many: 4,
    other: 5
}
  , Km = {
    select: i => i === 1 ? "one" : "other",
    resolvedOptions: () => ({
        pluralCategories: ["one", "other"]
    })
};
class gv {
    constructor(l, r={}) {
        this.languageUtils = l,
        this.options = r,
        this.logger = Vt.create("pluralResolver"),
        this.pluralRulesCache = {}
    }
    addRule(l, r) {
        this.rules[l] = r
    }
    clearCache() {
        this.pluralRulesCache = {}
    }
    getRule(l, r={}) {
        const u = ti(l === "dev" ? "en" : l)
          , f = r.ordinal ? "ordinal" : "cardinal"
          , d = JSON.stringify({
            cleanedCode: u,
            type: f
        });
        if (d in this.pluralRulesCache)
            return this.pluralRulesCache[d];
        let m;
        try {
            m = new Intl.PluralRules(u,{
                type: f
            })
        } catch {
            if (!Intl)
                return this.logger.error("No Intl support, please use an Intl polyfill!"),
                Km;
            if (!l.match(/-|_/))
                return Km;
            const p = this.languageUtils.getLanguagePartFromCode(l);
            m = this.getRule(p, r)
        }
        return this.pluralRulesCache[d] = m,
        m
    }
    needsPlural(l, r={}) {
        let u = this.getRule(l, r);
        return u || (u = this.getRule("dev", r)),
        u?.resolvedOptions().pluralCategories.length > 1
    }
    getPluralFormsOfKey(l, r, u={}) {
        return this.getSuffixes(l, u).map(f => `${r}${f}`)
    }
    getSuffixes(l, r={}) {
        let u = this.getRule(l, r);
        return u || (u = this.getRule("dev", r)),
        u ? u.resolvedOptions().pluralCategories.sort( (f, d) => Zm[f] - Zm[d]).map(f => `${this.options.prepend}${r.ordinal ? `ordinal${this.options.prepend}` : ""}${f}`) : []
    }
    getSuffix(l, r, u={}) {
        const f = this.getRule(l, u);
        return f ? `${this.options.prepend}${u.ordinal ? `ordinal${this.options.prepend}` : ""}${f.select(r)}` : (this.logger.warn(`no plural rule found for: ${l}`),
        this.getSuffix("dev", r, u))
    }
}
const Fm = (i, l, r, u=".", f=!0) => {
    let d = sv(i, l, r);
    return !d && f && le(r) && (d = Hu(i, r, u),
    d === void 0 && (d = Hu(l, r, u))),
    d
}
  , Tu = i => i.replace(/\$/g, "$$$$");
class pv {
    constructor(l={}) {
        this.logger = Vt.create("interpolator"),
        this.options = l,
        this.format = l?.interpolation?.format || (r => r),
        this.init(l)
    }
    init(l={}) {
        l.interpolation || (l.interpolation = {
            escapeValue: !0
        });
        const {escape: r, escapeValue: u, useRawValueToEscape: f, prefix: d, prefixEscaped: m, suffix: h, suffixEscaped: p, formatSeparator: x, unescapeSuffix: b, unescapePrefix: y, nestingPrefix: S, nestingPrefixEscaped: w, nestingSuffix: j, nestingSuffixEscaped: T, nestingOptionsSeparator: N, maxReplaces: M, alwaysFormat: k} = l.interpolation;
        this.escape = r !== void 0 ? r : ov,
        this.escapeValue = u !== void 0 ? u : !0,
        this.useRawValueToEscape = f !== void 0 ? f : !1,
        this.prefix = d ? Qa(d) : m || "{{",
        this.suffix = h ? Qa(h) : p || "}}",
        this.formatSeparator = x || ",",
        this.unescapePrefix = b ? "" : y || "-",
        this.unescapeSuffix = this.unescapePrefix ? "" : b || "",
        this.nestingPrefix = S ? Qa(S) : w || Qa("$t("),
        this.nestingSuffix = j ? Qa(j) : T || Qa(")"),
        this.nestingOptionsSeparator = N || ",",
        this.maxReplaces = M || 1e3,
        this.alwaysFormat = k !== void 0 ? k : !1,
        this.resetRegExp()
    }
    reset() {
        this.options && this.init(this.options)
    }
    resetRegExp() {
        const l = (r, u) => r?.source === u ? (r.lastIndex = 0,
        r) : new RegExp(u,"g");
        this.regexp = l(this.regexp, `${this.prefix}(.+?)${this.suffix}`),
        this.regexpUnescape = l(this.regexpUnescape, `${this.prefix}${this.unescapePrefix}(.+?)${this.unescapeSuffix}${this.suffix}`),
        this.nestingRegexp = l(this.nestingRegexp, `${this.nestingPrefix}((?:[^()"']+|"[^"]*"|'[^']*'|\\((?:[^()]|"[^"]*"|'[^']*')*\\))*?)${this.nestingSuffix}`)
    }
    interpolate(l, r, u, f) {
        let d, m, h;
        const p = this.options && this.options.interpolation && this.options.interpolation.defaultVariables || {}
          , x = w => {
            if (w.indexOf(this.formatSeparator) < 0) {
                const M = Fm(r, p, w, this.options.keySeparator, this.options.ignoreJSONStructure);
                return this.alwaysFormat ? this.format(M, void 0, u, {
                    ...f,
                    ...r,
                    interpolationkey: w
                }) : M
            }
            const j = w.split(this.formatSeparator)
              , T = j.shift().trim()
              , N = j.join(this.formatSeparator).trim();
            return this.format(Fm(r, p, T, this.options.keySeparator, this.options.ignoreJSONStructure), N, u, {
                ...f,
                ...r,
                interpolationkey: T
            })
        }
        ;
        this.resetRegExp();
        const b = f?.missingInterpolationHandler || this.options.missingInterpolationHandler
          , y = f?.interpolation?.skipOnVariables !== void 0 ? f.interpolation.skipOnVariables : this.options.interpolation.skipOnVariables;
        return [{
            regex: this.regexpUnescape,
            safeValue: w => Tu(w)
        }, {
            regex: this.regexp,
            safeValue: w => this.escapeValue ? Tu(this.escape(w)) : Tu(w)
        }].forEach(w => {
            for (h = 0; d = w.regex.exec(l); ) {
                const j = d[1].trim();
                if (m = x(j),
                m === void 0)
                    if (typeof b == "function") {
                        const N = b(l, d, f);
                        m = le(N) ? N : ""
                    } else if (f && Object.prototype.hasOwnProperty.call(f, j))
                        m = "";
                    else if (y) {
                        m = d[0];
                        continue
                    } else
                        this.logger.warn(`missed to pass in variable ${j} for interpolating ${l}`),
                        m = "";
                else
                    !le(m) && !this.useRawValueToEscape && (m = Hm(m));
                const T = w.safeValue(m);
                if (l = l.replace(d[0], T),
                y ? (w.regex.lastIndex += m.length,
                w.regex.lastIndex -= d[0].length) : w.regex.lastIndex = 0,
                h++,
                h >= this.maxReplaces)
                    break
            }
        }
        ),
        l
    }
    nest(l, r, u={}) {
        let f, d, m;
        const h = (p, x) => {
            const b = this.nestingOptionsSeparator;
            if (p.indexOf(b) < 0)
                return p;
            const y = p.split(new RegExp(`${b}[ ]*{`));
            let S = `{${y[1]}`;
            p = y[0],
            S = this.interpolate(S, m);
            const w = S.match(/'/g)
              , j = S.match(/"/g);
            ((w?.length ?? 0) % 2 === 0 && !j || j.length % 2 !== 0) && (S = S.replace(/'/g, '"'));
            try {
                m = JSON.parse(S),
                x && (m = {
                    ...x,
                    ...m
                })
            } catch (T) {
                return this.logger.warn(`failed parsing options string in nesting for key ${p}`, T),
                `${p}${b}${S}`
            }
            return m.defaultValue && m.defaultValue.indexOf(this.prefix) > -1 && delete m.defaultValue,
            p
        }
        ;
        for (; f = this.nestingRegexp.exec(l); ) {
            let p = [];
            m = {
                ...u
            },
            m = m.replace && !le(m.replace) ? m.replace : m,
            m.applyPostProcessor = !1,
            delete m.defaultValue;
            const x = /{.*}/.test(f[1]) ? f[1].lastIndexOf("}") + 1 : f[1].indexOf(this.formatSeparator);
            if (x !== -1 && (p = f[1].slice(x).split(this.formatSeparator).map(b => b.trim()).filter(Boolean),
            f[1] = f[1].slice(0, x)),
            d = r(h.call(this, f[1].trim(), m), m),
            d && f[0] === l && !le(d))
                return d;
            le(d) || (d = Hm(d)),
            d || (this.logger.warn(`missed to resolve ${f[1]} for nesting ${l}`),
            d = ""),
            p.length && (d = p.reduce( (b, y) => this.format(b, y, u.lng, {
                ...u,
                interpolationkey: f[1].trim()
            }), d.trim())),
            l = l.replace(f[0], d),
            this.regexp.lastIndex = 0
        }
        return l
    }
}
const xv = i => {
    let l = i.toLowerCase().trim();
    const r = {};
    if (i.indexOf("(") > -1) {
        const u = i.split("(");
        l = u[0].toLowerCase().trim();
        const f = u[1].substring(0, u[1].length - 1);
        l === "currency" && f.indexOf(":") < 0 ? r.currency || (r.currency = f.trim()) : l === "relativetime" && f.indexOf(":") < 0 ? r.range || (r.range = f.trim()) : f.split(";").forEach(m => {
            if (m) {
                const [h,...p] = m.split(":")
                  , x = p.join(":").trim().replace(/^'+|'+$/g, "")
                  , b = h.trim();
                r[b] || (r[b] = x),
                x === "false" && (r[b] = !1),
                x === "true" && (r[b] = !0),
                isNaN(x) || (r[b] = parseInt(x, 10))
            }
        }
        )
    }
    return {
        formatName: l,
        formatOptions: r
    }
}
  , Jm = i => {
    const l = {};
    return (r, u, f) => {
        let d = f;
        f && f.interpolationkey && f.formatParams && f.formatParams[f.interpolationkey] && f[f.interpolationkey] && (d = {
            ...d,
            [f.interpolationkey]: void 0
        });
        const m = u + JSON.stringify(d);
        let h = l[m];
        return h || (h = i(ti(u), f),
        l[m] = h),
        h(r)
    }
}
  , yv = i => (l, r, u) => i(ti(r), u)(l);
class vv {
    constructor(l={}) {
        this.logger = Vt.create("formatter"),
        this.options = l,
        this.init(l)
    }
    init(l, r={
        interpolation: {}
    }) {
        this.formatSeparator = r.interpolation.formatSeparator || ",";
        const u = r.cacheInBuiltFormats ? Jm : yv;
        this.formats = {
            number: u( (f, d) => {
                const m = new Intl.NumberFormat(f,{
                    ...d
                });
                return h => m.format(h)
            }
            ),
            currency: u( (f, d) => {
                const m = new Intl.NumberFormat(f,{
                    ...d,
                    style: "currency"
                });
                return h => m.format(h)
            }
            ),
            datetime: u( (f, d) => {
                const m = new Intl.DateTimeFormat(f,{
                    ...d
                });
                return h => m.format(h)
            }
            ),
            relativetime: u( (f, d) => {
                const m = new Intl.RelativeTimeFormat(f,{
                    ...d
                });
                return h => m.format(h, d.range || "day")
            }
            ),
            list: u( (f, d) => {
                const m = new Intl.ListFormat(f,{
                    ...d
                });
                return h => m.format(h)
            }
            )
        }
    }
    add(l, r) {
        this.formats[l.toLowerCase().trim()] = r
    }
    addCached(l, r) {
        this.formats[l.toLowerCase().trim()] = Jm(r)
    }
    format(l, r, u, f={}) {
        const d = r.split(this.formatSeparator);
        if (d.length > 1 && d[0].indexOf("(") > 1 && d[0].indexOf(")") < 0 && d.find(h => h.indexOf(")") > -1)) {
            const h = d.findIndex(p => p.indexOf(")") > -1);
            d[0] = [d[0], ...d.splice(1, h)].join(this.formatSeparator)
        }
        return d.reduce( (h, p) => {
            const {formatName: x, formatOptions: b} = xv(p);
            if (this.formats[x]) {
                let y = h;
                try {
                    const S = f?.formatParams?.[f.interpolationkey] || {}
                      , w = S.locale || S.lng || f.locale || f.lng || u;
                    y = this.formats[x](h, w, {
                        ...b,
                        ...f,
                        ...S
                    })
                } catch (S) {
                    this.logger.warn(S)
                }
                return y
            } else
                this.logger.warn(`there was no format function for ${x}`);
            return h
        }
        , l)
    }
}
const bv = (i, l) => {
    i.pending[l] !== void 0 && (delete i.pending[l],
    i.pendingCount--)
}
;
class wv extends Gs {
    constructor(l, r, u, f={}) {
        super(),
        this.backend = l,
        this.store = r,
        this.services = u,
        this.languageUtils = u.languageUtils,
        this.options = f,
        this.logger = Vt.create("backendConnector"),
        this.waitingReads = [],
        this.maxParallelReads = f.maxParallelReads || 10,
        this.readingCalls = 0,
        this.maxRetries = f.maxRetries >= 0 ? f.maxRetries : 5,
        this.retryTimeout = f.retryTimeout >= 1 ? f.retryTimeout : 350,
        this.state = {},
        this.queue = [],
        this.backend?.init?.(u, f.backend, f)
    }
    queueLoad(l, r, u, f) {
        const d = {}
          , m = {}
          , h = {}
          , p = {};
        return l.forEach(x => {
            let b = !0;
            r.forEach(y => {
                const S = `${x}|${y}`;
                !u.reload && this.store.hasResourceBundle(x, y) ? this.state[S] = 2 : this.state[S] < 0 || (this.state[S] === 1 ? m[S] === void 0 && (m[S] = !0) : (this.state[S] = 1,
                b = !1,
                m[S] === void 0 && (m[S] = !0),
                d[S] === void 0 && (d[S] = !0),
                p[y] === void 0 && (p[y] = !0)))
            }
            ),
            b || (h[x] = !0)
        }
        ),
        (Object.keys(d).length || Object.keys(m).length) && this.queue.push({
            pending: m,
            pendingCount: Object.keys(m).length,
            loaded: {},
            errors: [],
            callback: f
        }),
        {
            toLoad: Object.keys(d),
            pending: Object.keys(m),
            toLoadLanguages: Object.keys(h),
            toLoadNamespaces: Object.keys(p)
        }
    }
    loaded(l, r, u) {
        const f = l.split("|")
          , d = f[0]
          , m = f[1];
        r && this.emit("failedLoading", d, m, r),
        !r && u && this.store.addResourceBundle(d, m, u, void 0, void 0, {
            skipCopy: !0
        }),
        this.state[l] = r ? -1 : 2,
        r && u && (this.state[l] = 0);
        const h = {};
        this.queue.forEach(p => {
            iv(p.loaded, [d], m),
            bv(p, l),
            r && p.errors.push(r),
            p.pendingCount === 0 && !p.done && (Object.keys(p.loaded).forEach(x => {
                h[x] || (h[x] = {});
                const b = p.loaded[x];
                b.length && b.forEach(y => {
                    h[x][y] === void 0 && (h[x][y] = !0)
                }
                )
            }
            ),
            p.done = !0,
            p.errors.length ? p.callback(p.errors) : p.callback())
        }
        ),
        this.emit("loaded", h),
        this.queue = this.queue.filter(p => !p.done)
    }
    read(l, r, u, f=0, d=this.retryTimeout, m) {
        if (!l.length)
            return m(null, {});
        if (this.readingCalls >= this.maxParallelReads) {
            this.waitingReads.push({
                lng: l,
                ns: r,
                fcName: u,
                tried: f,
                wait: d,
                callback: m
            });
            return
        }
        this.readingCalls++;
        const h = (x, b) => {
            if (this.readingCalls--,
            this.waitingReads.length > 0) {
                const y = this.waitingReads.shift();
                this.read(y.lng, y.ns, y.fcName, y.tried, y.wait, y.callback)
            }
            if (x && b && f < this.maxRetries) {
                setTimeout( () => {
                    this.read.call(this, l, r, u, f + 1, d * 2, m)
                }
                , d);
                return
            }
            m(x, b)
        }
          , p = this.backend[u].bind(this.backend);
        if (p.length === 2) {
            try {
                const x = p(l, r);
                x && typeof x.then == "function" ? x.then(b => h(null, b)).catch(h) : h(null, x)
            } catch (x) {
                h(x)
            }
            return
        }
        return p(l, r, h)
    }
    prepareLoading(l, r, u={}, f) {
        if (!this.backend)
            return this.logger.warn("No backend was added via i18next.use. Will not load resources."),
            f && f();
        le(l) && (l = this.languageUtils.toResolveHierarchy(l)),
        le(r) && (r = [r]);
        const d = this.queueLoad(l, r, u, f);
        if (!d.toLoad.length)
            return d.pending.length || f(),
            null;
        d.toLoad.forEach(m => {
            this.loadOne(m)
        }
        )
    }
    load(l, r, u) {
        this.prepareLoading(l, r, {}, u)
    }
    reload(l, r, u) {
        this.prepareLoading(l, r, {
            reload: !0
        }, u)
    }
    loadOne(l, r="") {
        const u = l.split("|")
          , f = u[0]
          , d = u[1];
        this.read(f, d, "read", void 0, void 0, (m, h) => {
            m && this.logger.warn(`${r}loading namespace ${d} for language ${f} failed`, m),
            !m && h && this.logger.log(`${r}loaded namespace ${d} for language ${f}`, h),
            this.loaded(l, m, h)
        }
        )
    }
    saveMissing(l, r, u, f, d, m={}, h= () => {}
    ) {
        if (this.services?.utils?.hasLoadedNamespace && !this.services?.utils?.hasLoadedNamespace(r)) {
            this.logger.warn(`did not save key "${u}" as the namespace "${r}" was not yet loaded`, "This means something IS WRONG in your setup. You access the t function before i18next.init / i18next.loadNamespace / i18next.changeLanguage was done. Wait for the callback or Promise to resolve before accessing it!!!");
            return
        }
        if (!(u == null || u === "")) {
            if (this.backend?.create) {
                const p = {
                    ...m,
                    isUpdate: d
                }
                  , x = this.backend.create.bind(this.backend);
                if (x.length < 6)
                    try {
                        let b;
                        x.length === 5 ? b = x(l, r, u, f, p) : b = x(l, r, u, f),
                        b && typeof b.then == "function" ? b.then(y => h(null, y)).catch(h) : h(null, b)
                    } catch (b) {
                        h(b)
                    }
                else
                    x(l, r, u, f, h, p)
            }
            !l || !l[0] || this.store.addResource(l[0], r, u, f)
        }
    }
}
const $m = () => ({
    debug: !1,
    initAsync: !0,
    ns: ["translation"],
    defaultNS: ["translation"],
    fallbackLng: ["dev"],
    fallbackNS: !1,
    supportedLngs: !1,
    nonExplicitSupportedLngs: !1,
    load: "all",
    preload: !1,
    simplifyPluralSuffix: !0,
    keySeparator: ".",
    nsSeparator: ":",
    pluralSeparator: "_",
    contextSeparator: "_",
    partialBundledLanguages: !1,
    saveMissing: !1,
    updateMissing: !1,
    saveMissingTo: "fallback",
    saveMissingPlurals: !0,
    missingKeyHandler: !1,
    missingInterpolationHandler: !1,
    postProcess: !1,
    postProcessPassResolved: !1,
    returnNull: !1,
    returnEmptyString: !0,
    returnObjects: !1,
    joinArrays: !1,
    returnedObjectHandler: !1,
    parseMissingKeyHandler: !1,
    appendNamespaceToMissingKey: !1,
    appendNamespaceToCIMode: !1,
    overloadTranslationOptionHandler: i => {
        let l = {};
        if (typeof i[1] == "object" && (l = i[1]),
        le(i[1]) && (l.defaultValue = i[1]),
        le(i[2]) && (l.tDescription = i[2]),
        typeof i[2] == "object" || typeof i[3] == "object") {
            const r = i[3] || i[2];
            Object.keys(r).forEach(u => {
                l[u] = r[u]
            }
            )
        }
        return l
    }
    ,
    interpolation: {
        escapeValue: !0,
        format: i => i,
        prefix: "{{",
        suffix: "}}",
        formatSeparator: ",",
        unescapePrefix: "-",
        nestingPrefix: "$t(",
        nestingSuffix: ")",
        nestingOptionsSeparator: ",",
        maxReplaces: 1e3,
        skipOnVariables: !0
    },
    cacheInBuiltFormats: !0
})
  , Wm = i => (le(i.ns) && (i.ns = [i.ns]),
le(i.fallbackLng) && (i.fallbackLng = [i.fallbackLng]),
le(i.fallbackNS) && (i.fallbackNS = [i.fallbackNS]),
i.supportedLngs?.indexOf?.("cimode") < 0 && (i.supportedLngs = i.supportedLngs.concat(["cimode"])),
typeof i.initImmediate == "boolean" && (i.initAsync = i.initImmediate),
i)
  , Os = () => {}
  , Sv = i => {
    Object.getOwnPropertyNames(Object.getPrototypeOf(i)).forEach(r => {
        typeof i[r] == "function" && (i[r] = i[r].bind(i))
    }
    )
}
;
class ni extends Gs {
    constructor(l={}, r) {
        if (super(),
        this.options = Wm(l),
        this.services = {},
        this.logger = Vt,
        this.modules = {
            external: []
        },
        Sv(this),
        r && !this.isInitialized && !l.isClone) {
            if (!this.options.initAsync)
                return this.init(l, r),
                this;
            setTimeout( () => {
                this.init(l, r)
            }
            , 0)
        }
    }
    init(l={}, r) {
        this.isInitializing = !0,
        typeof l == "function" && (r = l,
        l = {}),
        l.defaultNS == null && l.ns && (le(l.ns) ? l.defaultNS = l.ns : l.ns.indexOf("translation") < 0 && (l.defaultNS = l.ns[0]));
        const u = $m();
        this.options = {
            ...u,
            ...this.options,
            ...Wm(l)
        },
        this.options.interpolation = {
            ...u.interpolation,
            ...this.options.interpolation
        },
        l.keySeparator !== void 0 && (this.options.userDefinedKeySeparator = l.keySeparator),
        l.nsSeparator !== void 0 && (this.options.userDefinedNsSeparator = l.nsSeparator);
        const f = x => x ? typeof x == "function" ? new x : x : null;
        if (!this.options.isClone) {
            this.modules.logger ? Vt.init(f(this.modules.logger), this.options) : Vt.init(null, this.options);
            let x;
            this.modules.formatter ? x = this.modules.formatter : x = vv;
            const b = new Xm(this.options);
            this.store = new Ym(this.options.resources,this.options);
            const y = this.services;
            y.logger = Vt,
            y.resourceStore = this.store,
            y.languageUtils = b,
            y.pluralResolver = new gv(b,{
                prepend: this.options.pluralSeparator,
                simplifyPluralSuffix: this.options.simplifyPluralSuffix
            }),
            this.options.interpolation.format && this.options.interpolation.format !== u.interpolation.format && this.logger.deprecate("init: you are still using the legacy format function, please use the new approach: https://www.i18next.com/translation-function/formatting"),
            x && (!this.options.interpolation.format || this.options.interpolation.format === u.interpolation.format) && (y.formatter = f(x),
            y.formatter.init && y.formatter.init(y, this.options),
            this.options.interpolation.format = y.formatter.format.bind(y.formatter)),
            y.interpolator = new pv(this.options),
            y.utils = {
                hasLoadedNamespace: this.hasLoadedNamespace.bind(this)
            },
            y.backendConnector = new wv(f(this.modules.backend),y.resourceStore,y,this.options),
            y.backendConnector.on("*", (w, ...j) => {
                this.emit(w, ...j)
            }
            ),
            this.modules.languageDetector && (y.languageDetector = f(this.modules.languageDetector),
            y.languageDetector.init && y.languageDetector.init(y, this.options.detection, this.options)),
            this.modules.i18nFormat && (y.i18nFormat = f(this.modules.i18nFormat),
            y.i18nFormat.init && y.i18nFormat.init(this)),
            this.translator = new Hs(this.services,this.options),
            this.translator.on("*", (w, ...j) => {
                this.emit(w, ...j)
            }
            ),
            this.modules.external.forEach(w => {
                w.init && w.init(this)
            }
            )
        }
        if (this.format = this.options.interpolation.format,
        r || (r = Os),
        this.options.fallbackLng && !this.services.languageDetector && !this.options.lng) {
            const x = this.services.languageUtils.getFallbackCodes(this.options.fallbackLng);
            x.length > 0 && x[0] !== "dev" && (this.options.lng = x[0])
        }
        !this.services.languageDetector && !this.options.lng && this.logger.warn("init: no languageDetector is used and no lng is defined"),
        ["getResource", "hasResourceBundle", "getResourceBundle", "getDataByLanguage"].forEach(x => {
            this[x] = (...b) => this.store[x](...b)
        }
        ),
        ["addResource", "addResources", "addResourceBundle", "removeResourceBundle"].forEach(x => {
            this[x] = (...b) => (this.store[x](...b),
            this)
        }
        );
        const h = Fl()
          , p = () => {
            const x = (b, y) => {
                this.isInitializing = !1,
                this.isInitialized && !this.initializedStoreOnce && this.logger.warn("init: i18next is already initialized. You should call init just once!"),
                this.isInitialized = !0,
                this.options.isClone || this.logger.log("initialized", this.options),
                this.emit("initialized", this.options),
                h.resolve(y),
                r(b, y)
            }
            ;
            if (this.languages && !this.isInitialized)
                return x(null, this.t.bind(this));
            this.changeLanguage(this.options.lng, x)
        }
        ;
        return this.options.resources || !this.options.initAsync ? p() : setTimeout(p, 0),
        h
    }
    loadResources(l, r=Os) {
        let u = r;
        const f = le(l) ? l : this.language;
        if (typeof l == "function" && (u = l),
        !this.options.resources || this.options.partialBundledLanguages) {
            if (f?.toLowerCase() === "cimode" && (!this.options.preload || this.options.preload.length === 0))
                return u();
            const d = []
              , m = h => {
                if (!h || h === "cimode")
                    return;
                this.services.languageUtils.toResolveHierarchy(h).forEach(x => {
                    x !== "cimode" && d.indexOf(x) < 0 && d.push(x)
                }
                )
            }
            ;
            f ? m(f) : this.services.languageUtils.getFallbackCodes(this.options.fallbackLng).forEach(p => m(p)),
            this.options.preload?.forEach?.(h => m(h)),
            this.services.backendConnector.load(d, this.options.ns, h => {
                !h && !this.resolvedLanguage && this.language && this.setResolvedLanguage(this.language),
                u(h)
            }
            )
        } else
            u(null)
    }
    reloadResources(l, r, u) {
        const f = Fl();
        return typeof l == "function" && (u = l,
        l = void 0),
        typeof r == "function" && (u = r,
        r = void 0),
        l || (l = this.languages),
        r || (r = this.options.ns),
        u || (u = Os),
        this.services.backendConnector.reload(l, r, d => {
            f.resolve(),
            u(d)
        }
        ),
        f
    }
    use(l) {
        if (!l)
            throw new Error("You are passing an undefined module! Please check the object you are passing to i18next.use()");
        if (!l.type)
            throw new Error("You are passing a wrong module! Please check the object you are passing to i18next.use()");
        return l.type === "backend" && (this.modules.backend = l),
        (l.type === "logger" || l.log && l.warn && l.error) && (this.modules.logger = l),
        l.type === "languageDetector" && (this.modules.languageDetector = l),
        l.type === "i18nFormat" && (this.modules.i18nFormat = l),
        l.type === "postProcessor" && Xg.addPostProcessor(l),
        l.type === "formatter" && (this.modules.formatter = l),
        l.type === "3rdParty" && this.modules.external.push(l),
        this
    }
    setResolvedLanguage(l) {
        if (!(!l || !this.languages) && !(["cimode", "dev"].indexOf(l) > -1)) {
            for (let r = 0; r < this.languages.length; r++) {
                const u = this.languages[r];
                if (!(["cimode", "dev"].indexOf(u) > -1) && this.store.hasLanguageSomeTranslations(u)) {
                    this.resolvedLanguage = u;
                    break
                }
            }
            !this.resolvedLanguage && this.languages.indexOf(l) < 0 && this.store.hasLanguageSomeTranslations(l) && (this.resolvedLanguage = l,
            this.languages.unshift(l))
        }
    }
    changeLanguage(l, r) {
        this.isLanguageChangingTo = l;
        const u = Fl();
        this.emit("languageChanging", l);
        const f = h => {
            this.language = h,
            this.languages = this.services.languageUtils.toResolveHierarchy(h),
            this.resolvedLanguage = void 0,
            this.setResolvedLanguage(h)
        }
          , d = (h, p) => {
            p ? this.isLanguageChangingTo === l && (f(p),
            this.translator.changeLanguage(p),
            this.isLanguageChangingTo = void 0,
            this.emit("languageChanged", p),
            this.logger.log("languageChanged", p)) : this.isLanguageChangingTo = void 0,
            u.resolve( (...x) => this.t(...x)),
            r && r(h, (...x) => this.t(...x))
        }
          , m = h => {
            !l && !h && this.services.languageDetector && (h = []);
            const p = le(h) ? h : h && h[0]
              , x = this.store.hasLanguageSomeTranslations(p) ? p : this.services.languageUtils.getBestMatchFromCodes(le(h) ? [h] : h);
            x && (this.language || f(x),
            this.translator.language || this.translator.changeLanguage(x),
            this.services.languageDetector?.cacheUserLanguage?.(x)),
            this.loadResources(x, b => {
                d(b, x)
            }
            )
        }
        ;
        return !l && this.services.languageDetector && !this.services.languageDetector.async ? m(this.services.languageDetector.detect()) : !l && this.services.languageDetector && this.services.languageDetector.async ? this.services.languageDetector.detect.length === 0 ? this.services.languageDetector.detect().then(m) : this.services.languageDetector.detect(m) : m(l),
        u
    }
    getFixedT(l, r, u) {
        const f = (d, m, ...h) => {
            let p;
            typeof m != "object" ? p = this.options.overloadTranslationOptionHandler([d, m].concat(h)) : p = {
                ...m
            },
            p.lng = p.lng || f.lng,
            p.lngs = p.lngs || f.lngs,
            p.ns = p.ns || f.ns,
            p.keyPrefix !== "" && (p.keyPrefix = p.keyPrefix || u || f.keyPrefix);
            const x = this.options.keySeparator || ".";
            let b;
            return p.keyPrefix && Array.isArray(d) ? b = d.map(y => (typeof y == "function" && (y = Bu(y, m)),
            `${p.keyPrefix}${x}${y}`)) : (typeof d == "function" && (d = Bu(d, m)),
            b = p.keyPrefix ? `${p.keyPrefix}${x}${d}` : d),
            this.t(b, p)
        }
        ;
        return le(l) ? f.lng = l : f.lngs = l,
        f.ns = r,
        f.keyPrefix = u,
        f
    }
    t(...l) {
        return this.translator?.translate(...l)
    }
    exists(...l) {
        return this.translator?.exists(...l)
    }
    setDefaultNamespace(l) {
        this.options.defaultNS = l
    }
    hasLoadedNamespace(l, r={}) {
        if (!this.isInitialized)
            return this.logger.warn("hasLoadedNamespace: i18next was not initialized", this.languages),
            !1;
        if (!this.languages || !this.languages.length)
            return this.logger.warn("hasLoadedNamespace: i18n.languages were undefined or empty", this.languages),
            !1;
        const u = r.lng || this.resolvedLanguage || this.languages[0]
          , f = this.options ? this.options.fallbackLng : !1
          , d = this.languages[this.languages.length - 1];
        if (u.toLowerCase() === "cimode")
            return !0;
        const m = (h, p) => {
            const x = this.services.backendConnector.state[`${h}|${p}`];
            return x === -1 || x === 0 || x === 2
        }
        ;
        if (r.precheck) {
            const h = r.precheck(this, m);
            if (h !== void 0)
                return h
        }
        return !!(this.hasResourceBundle(u, l) || !this.services.backendConnector.backend || this.options.resources && !this.options.partialBundledLanguages || m(u, l) && (!f || m(d, l)))
    }
    loadNamespaces(l, r) {
        const u = Fl();
        return this.options.ns ? (le(l) && (l = [l]),
        l.forEach(f => {
            this.options.ns.indexOf(f) < 0 && this.options.ns.push(f)
        }
        ),
        this.loadResources(f => {
            u.resolve(),
            r && r(f)
        }
        ),
        u) : (r && r(),
        Promise.resolve())
    }
    loadLanguages(l, r) {
        const u = Fl();
        le(l) && (l = [l]);
        const f = this.options.preload || []
          , d = l.filter(m => f.indexOf(m) < 0 && this.services.languageUtils.isSupportedCode(m));
        return d.length ? (this.options.preload = f.concat(d),
        this.loadResources(m => {
            u.resolve(),
            r && r(m)
        }
        ),
        u) : (r && r(),
        Promise.resolve())
    }
    dir(l) {
        if (l || (l = this.resolvedLanguage || (this.languages?.length > 0 ? this.languages[0] : this.language)),
        !l)
            return "rtl";
        try {
            const f = new Intl.Locale(l);
            if (f && f.getTextInfo) {
                const d = f.getTextInfo();
                if (d && d.direction)
                    return d.direction
            }
        } catch {}
        const r = ["ar", "shu", "sqr", "ssh", "xaa", "yhd", "yud", "aao", "abh", "abv", "acm", "acq", "acw", "acx", "acy", "adf", "ads", "aeb", "aec", "afb", "ajp", "apc", "apd", "arb", "arq", "ars", "ary", "arz", "auz", "avl", "ayh", "ayl", "ayn", "ayp", "bbz", "pga", "he", "iw", "ps", "pbt", "pbu", "pst", "prp", "prd", "ug", "ur", "ydd", "yds", "yih", "ji", "yi", "hbo", "men", "xmn", "fa", "jpr", "peo", "pes", "prs", "dv", "sam", "ckb"]
          , u = this.services?.languageUtils || new Xm($m());
        return l.toLowerCase().indexOf("-latn") > 1 ? "ltr" : r.indexOf(u.getLanguagePartFromCode(l)) > -1 || l.toLowerCase().indexOf("-arab") > 1 ? "rtl" : "ltr"
    }
    static createInstance(l={}, r) {
        return new ni(l,r)
    }
    cloneInstance(l={}, r=Os) {
        const u = l.forkResourceStore;
        u && delete l.forkResourceStore;
        const f = {
            ...this.options,
            ...l,
            isClone: !0
        }
          , d = new ni(f);
        if ((l.debug !== void 0 || l.prefix !== void 0) && (d.logger = d.logger.clone(l)),
        ["store", "services", "language"].forEach(h => {
            d[h] = this[h]
        }
        ),
        d.services = {
            ...this.services
        },
        d.services.utils = {
            hasLoadedNamespace: d.hasLoadedNamespace.bind(d)
        },
        u) {
            const h = Object.keys(this.store.data).reduce( (p, x) => (p[x] = {
                ...this.store.data[x]
            },
            p[x] = Object.keys(p[x]).reduce( (b, y) => (b[y] = {
                ...p[x][y]
            },
            b), p[x]),
            p), {});
            d.store = new Ym(h,f),
            d.services.resourceStore = d.store
        }
        return d.translator = new Hs(d.services,f),
        d.translator.on("*", (h, ...p) => {
            d.emit(h, ...p)
        }
        ),
        d.init(f, r),
        d.translator.options = f,
        d.translator.backendConnector.services.utils = {
            hasLoadedNamespace: d.hasLoadedNamespace.bind(d)
        },
        d
    }
    toJSON() {
        return {
            options: this.options,
            store: this.store,
            language: this.language,
            languages: this.languages,
            resolvedLanguage: this.resolvedLanguage
        }
    }
}
const tt = ni.createInstance();
tt.createInstance = ni.createInstance;
tt.createInstance;
tt.dir;
tt.init;
tt.loadResources;
tt.reloadResources;
tt.use;
tt.changeLanguage;
tt.getFixedT;
tt.t;
tt.exists;
tt.setDefaultNamespace;
tt.hasLoadedNamespace;
tt.loadNamespaces;
tt.loadLanguages;
const jv = /&(?:amp|#38|lt|#60|gt|#62|apos|#39|quot|#34|nbsp|#160|copy|#169|reg|#174|hellip|#8230|#x2F|#47);/g
  , Nv = {
    "&amp;": "&",
    "&#38;": "&",
    "&lt;": "<",
    "&#60;": "<",
    "&gt;": ">",
    "&#62;": ">",
    "&apos;": "'",
    "&#39;": "'",
    "&quot;": '"',
    "&#34;": '"',
    "&nbsp;": " ",
    "&#160;": " ",
    "&copy;": "©",
    "&#169;": "©",
    "&reg;": "®",
    "&#174;": "®",
    "&hellip;": "…",
    "&#8230;": "…",
    "&#x2F;": "/",
    "&#47;": "/"
}
  , Ev = i => Nv[i]
  , Cv = i => i.replace(jv, Ev);
let Im = {
    bindI18n: "languageChanged",
    bindI18nStore: "",
    transEmptyNodeValue: "",
    transSupportBasicHtmlNodes: !0,
    transWrapTextNodes: "",
    transKeepBasicHtmlNodesFor: ["br", "strong", "i", "p"],
    useSuspense: !0,
    unescape: Cv
};
const _v = (i={}) => {
    Im = {
        ...Im,
        ...i
    }
}
  , Tv = {
    type: "3rdParty",
    init(i) {
        _v(i.options.react)
    }
}
  , Av = U.createContext();
function Ov({i18n: i, defaultNS: l, children: r}) {
    const u = U.useMemo( () => ({
        i18n: i,
        defaultNS: l
    }), [i, l]);
    return U.createElement(Av.Provider, {
        value: u
    }, r)
}
const {slice: Rv, forEach: Lv} = [];
function Mv(i) {
    return Lv.call(Rv.call(arguments, 1), l => {
        if (l)
            for (const r in l)
                i[r] === void 0 && (i[r] = l[r])
    }
    ),
    i
}
function Dv(i) {
    return typeof i != "string" ? !1 : [/<\s*script.*?>/i, /<\s*\/\s*script\s*>/i, /<\s*img.*?on\w+\s*=/i, /<\s*\w+\s*on\w+\s*=.*?>/i, /javascript\s*:/i, /vbscript\s*:/i, /expression\s*\(/i, /eval\s*\(/i, /alert\s*\(/i, /document\.cookie/i, /document\.write\s*\(/i, /window\.location/i, /innerHTML/i].some(r => r.test(i))
}
const Pm = /^[\u0009\u0020-\u007e\u0080-\u00ff]+$/
  , zv = function(i, l) {
    const u = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {
        path: "/"
    }
      , f = encodeURIComponent(l);
    let d = `${i}=${f}`;
    if (u.maxAge > 0) {
        const m = u.maxAge - 0;
        if (Number.isNaN(m))
            throw new Error("maxAge should be a Number");
        d += `; Max-Age=${Math.floor(m)}`
    }
    if (u.domain) {
        if (!Pm.test(u.domain))
            throw new TypeError("option domain is invalid");
        d += `; Domain=${u.domain}`
    }
    if (u.path) {
        if (!Pm.test(u.path))
            throw new TypeError("option path is invalid");
        d += `; Path=${u.path}`
    }
    if (u.expires) {
        if (typeof u.expires.toUTCString != "function")
            throw new TypeError("option expires is invalid");
        d += `; Expires=${u.expires.toUTCString()}`
    }
    if (u.httpOnly && (d += "; HttpOnly"),
    u.secure && (d += "; Secure"),
    u.sameSite)
        switch (typeof u.sameSite == "string" ? u.sameSite.toLowerCase() : u.sameSite) {
        case !0:
            d += "; SameSite=Strict";
            break;
        case "lax":
            d += "; SameSite=Lax";
            break;
        case "strict":
            d += "; SameSite=Strict";
            break;
        case "none":
            d += "; SameSite=None";
            break;
        default:
            throw new TypeError("option sameSite is invalid")
        }
    return u.partitioned && (d += "; Partitioned"),
    d
}
  , eg = {
    create(i, l, r, u) {
        let f = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : {
            path: "/",
            sameSite: "strict"
        };
        r && (f.expires = new Date,
        f.expires.setTime(f.expires.getTime() + r * 60 * 1e3)),
        u && (f.domain = u),
        document.cookie = zv(i, l, f)
    },
    read(i) {
        const l = `${i}=`
          , r = document.cookie.split(";");
        for (let u = 0; u < r.length; u++) {
            let f = r[u];
            for (; f.charAt(0) === " "; )
                f = f.substring(1, f.length);
            if (f.indexOf(l) === 0)
                return f.substring(l.length, f.length)
        }
        return null
    },
    remove(i, l) {
        this.create(i, "", -1, l)
    }
};
var Uv = {
    name: "cookie",
    lookup(i) {
        let {lookupCookie: l} = i;
        if (l && typeof document < "u")
            return eg.read(l) || void 0
    },
    cacheUserLanguage(i, l) {
        let {lookupCookie: r, cookieMinutes: u, cookieDomain: f, cookieOptions: d} = l;
        r && typeof document < "u" && eg.create(r, i, u, f, d)
    }
}
  , qv = {
    name: "querystring",
    lookup(i) {
        let {lookupQuerystring: l} = i, r;
        if (typeof window < "u") {
            let {search: u} = window.location;
            !window.location.search && window.location.hash?.indexOf("?") > -1 && (u = window.location.hash.substring(window.location.hash.indexOf("?")));
            const d = u.substring(1).split("&");
            for (let m = 0; m < d.length; m++) {
                const h = d[m].indexOf("=");
                h > 0 && d[m].substring(0, h) === l && (r = d[m].substring(h + 1))
            }
        }
        return r
    }
}
  , Hv = {
    name: "hash",
    lookup(i) {
        let {lookupHash: l, lookupFromHashIndex: r} = i, u;
        if (typeof window < "u") {
            const {hash: f} = window.location;
            if (f && f.length > 2) {
                const d = f.substring(1);
                if (l) {
                    const m = d.split("&");
                    for (let h = 0; h < m.length; h++) {
                        const p = m[h].indexOf("=");
                        p > 0 && m[h].substring(0, p) === l && (u = m[h].substring(p + 1))
                    }
                }
                if (u)
                    return u;
                if (!u && r > -1) {
                    const m = f.match(/\/([a-zA-Z-]*)/g);
                    return Array.isArray(m) ? m[typeof r == "number" ? r : 0]?.replace("/", "") : void 0
                }
            }
        }
        return u
    }
};
let Xa = null;
const tg = () => {
    if (Xa !== null)
        return Xa;
    try {
        if (Xa = typeof window < "u" && window.localStorage !== null,
        !Xa)
            return !1;
        const i = "i18next.translate.boo";
        window.localStorage.setItem(i, "foo"),
        window.localStorage.removeItem(i)
    } catch {
        Xa = !1
    }
    return Xa
}
;
var Bv = {
    name: "localStorage",
    lookup(i) {
        let {lookupLocalStorage: l} = i;
        if (l && tg())
            return window.localStorage.getItem(l) || void 0
    },
    cacheUserLanguage(i, l) {
        let {lookupLocalStorage: r} = l;
        r && tg() && window.localStorage.setItem(r, i)
    }
};
let Za = null;
const ng = () => {
    if (Za !== null)
        return Za;
    try {
        if (Za = typeof window < "u" && window.sessionStorage !== null,
        !Za)
            return !1;
        const i = "i18next.translate.boo";
        window.sessionStorage.setItem(i, "foo"),
        window.sessionStorage.removeItem(i)
    } catch {
        Za = !1
    }
    return Za
}
;
var kv = {
    name: "sessionStorage",
    lookup(i) {
        let {lookupSessionStorage: l} = i;
        if (l && ng())
            return window.sessionStorage.getItem(l) || void 0
    },
    cacheUserLanguage(i, l) {
        let {lookupSessionStorage: r} = l;
        r && ng() && window.sessionStorage.setItem(r, i)
    }
}
  , Gv = {
    name: "navigator",
    lookup(i) {
        const l = [];
        if (typeof navigator < "u") {
            const {languages: r, userLanguage: u, language: f} = navigator;
            if (r)
                for (let d = 0; d < r.length; d++)
                    l.push(r[d]);
            u && l.push(u),
            f && l.push(f)
        }
        return l.length > 0 ? l : void 0
    }
}
  , Yv = {
    name: "htmlTag",
    lookup(i) {
        let {htmlTag: l} = i, r;
        const u = l || (typeof document < "u" ? document.documentElement : null);
        return u && typeof u.getAttribute == "function" && (r = u.getAttribute("lang")),
        r
    }
}
  , Vv = {
    name: "path",
    lookup(i) {
        let {lookupFromPathIndex: l} = i;
        if (typeof window > "u")
            return;
        const r = window.location.pathname.match(/\/([a-zA-Z-]*)/g);
        return Array.isArray(r) ? r[typeof l == "number" ? l : 0]?.replace("/", "") : void 0
    }
}
  , Qv = {
    name: "subdomain",
    lookup(i) {
        let {lookupFromSubdomainIndex: l} = i;
        const r = typeof l == "number" ? l + 1 : 1
          , u = typeof window < "u" && window.location?.hostname?.match(/^(\w{2,5})\.(([a-z0-9-]{1,63}\.[a-z]{2,6})|localhost)/i);
        if (u)
            return u[r]
    }
};
let Kg = !1;
try {
    document.cookie,
    Kg = !0
} catch {}
const Fg = ["querystring", "cookie", "localStorage", "sessionStorage", "navigator", "htmlTag"];
Kg || Fg.splice(1, 1);
const Xv = () => ({
    order: Fg,
    lookupQuerystring: "lng",
    lookupCookie: "i18next",
    lookupLocalStorage: "i18nextLng",
    lookupSessionStorage: "i18nextLng",
    caches: ["localStorage"],
    excludeCacheFor: ["cimode"],
    convertDetectedLanguage: i => i
});
class Jg {
    constructor(l) {
        let r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
        this.type = "languageDetector",
        this.detectors = {},
        this.init(l, r)
    }
    init() {
        let l = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {
            languageUtils: {}
        }
          , r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}
          , u = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
        this.services = l,
        this.options = Mv(r, this.options || {}, Xv()),
        typeof this.options.convertDetectedLanguage == "string" && this.options.convertDetectedLanguage.indexOf("15897") > -1 && (this.options.convertDetectedLanguage = f => f.replace("-", "_")),
        this.options.lookupFromUrlIndex && (this.options.lookupFromPathIndex = this.options.lookupFromUrlIndex),
        this.i18nOptions = u,
        this.addDetector(Uv),
        this.addDetector(qv),
        this.addDetector(Bv),
        this.addDetector(kv),
        this.addDetector(Gv),
        this.addDetector(Yv),
        this.addDetector(Vv),
        this.addDetector(Qv),
        this.addDetector(Hv)
    }
    addDetector(l) {
        return this.detectors[l.name] = l,
        this
    }
    detect() {
        let l = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : this.options.order
          , r = [];
        return l.forEach(u => {
            if (this.detectors[u]) {
                let f = this.detectors[u].lookup(this.options);
                f && typeof f == "string" && (f = [f]),
                f && (r = r.concat(f))
            }
        }
        ),
        r = r.filter(u => u != null && !Dv(u)).map(u => this.options.convertDetectedLanguage(u)),
        this.services && this.services.languageUtils && this.services.languageUtils.getBestMatchFromCodes ? r : r.length > 0 ? r[0] : null
    }
    cacheUserLanguage(l) {
        let r = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : this.options.caches;
        r && (this.options.excludeCacheFor && this.options.excludeCacheFor.indexOf(l) > -1 || r.forEach(u => {
            this.detectors[u] && this.detectors[u].cacheUserLanguage(l, this.options)
        }
        ))
    }
}
Jg.type = "languageDetector";
const ag = Object.assign({})
  , Pl = {};
Object.keys(ag).forEach(i => {
    const l = i.match(/\.\/([^/]+)\/([^/]+)\.ts$/);
    if (l) {
        const [,r] = l
          , u = ag[i];
        Pl[r] || (Pl[r] = {
            translation: {}
        }),
        u.default && (Pl[r].translation = {
            ...Pl[r].translation,
            ...u.default
        })
    }
}
);
tt.use(Jg).use(Tv).init({
    lng: "en",
    fallbackLng: "en",
    debug: !1,
    resources: Pl,
    interpolation: {
        escapeValue: !1
    }
});
var Au = {
    exports: {}
}
  , Jl = {}
  , Ou = {
    exports: {}
}
  , Ru = {};
var lg;
function Zv() {
    return lg || (lg = 1,
    (function(i) {
        function l(z, Q) {
            var te = z.length;
            z.push(Q);
            e: for (; 0 < te; ) {
                var be = te - 1 >>> 1
                  , Ne = z[be];
                if (0 < f(Ne, Q))
                    z[be] = Q,
                    z[te] = Ne,
                    te = be;
                else
                    break e
            }
        }
        function r(z) {
            return z.length === 0 ? null : z[0]
        }
        function u(z) {
            if (z.length === 0)
                return null;
            var Q = z[0]
              , te = z.pop();
            if (te !== Q) {
                z[0] = te;
                e: for (var be = 0, Ne = z.length, C = Ne >>> 1; be < C; ) {
                    var H = 2 * (be + 1) - 1
                      , Z = z[H]
                      , J = H + 1
                      , se = z[J];
                    if (0 > f(Z, te))
                        J < Ne && 0 > f(se, Z) ? (z[be] = se,
                        z[J] = te,
                        be = J) : (z[be] = Z,
                        z[H] = te,
                        be = H);
                    else if (J < Ne && 0 > f(se, te))
                        z[be] = se,
                        z[J] = te,
                        be = J;
                    else
                        break e
                }
            }
            return Q
        }
        function f(z, Q) {
            var te = z.sortIndex - Q.sortIndex;
            return te !== 0 ? te : z.id - Q.id
        }
        if (i.unstable_now = void 0,
        typeof performance == "object" && typeof performance.now == "function") {
            var d = performance;
            i.unstable_now = function() {
                return d.now()
            }
        } else {
            var m = Date
              , h = m.now();
            i.unstable_now = function() {
                return m.now() - h
            }
        }
        var p = []
          , x = []
          , b = 1
          , y = null
          , S = 3
          , w = !1
          , j = !1
          , T = !1
          , N = !1
          , M = typeof setTimeout == "function" ? setTimeout : null
          , k = typeof clearTimeout == "function" ? clearTimeout : null
          , Y = typeof setImmediate < "u" ? setImmediate : null;
        function F(z) {
            for (var Q = r(x); Q !== null; ) {
                if (Q.callback === null)
                    u(x);
                else if (Q.startTime <= z)
                    u(x),
                    Q.sortIndex = Q.expirationTime,
                    l(p, Q);
                else
                    break;
                Q = r(x)
            }
        }
        function W(z) {
            if (T = !1,
            F(z),
            !j)
                if (r(p) !== null)
                    j = !0,
                    oe || (oe = !0,
                    K());
                else {
                    var Q = r(x);
                    Q !== null && fe(W, Q.startTime - z)
                }
        }
        var oe = !1
          , I = -1
          , ye = 5
          , Ce = -1;
        function V() {
            return N ? !0 : !(i.unstable_now() - Ce < ye)
        }
        function X() {
            if (N = !1,
            oe) {
                var z = i.unstable_now();
                Ce = z;
                var Q = !0;
                try {
                    e: {
                        j = !1,
                        T && (T = !1,
                        k(I),
                        I = -1),
                        w = !0;
                        var te = S;
                        try {
                            t: {
                                for (F(z),
                                y = r(p); y !== null && !(y.expirationTime > z && V()); ) {
                                    var be = y.callback;
                                    if (typeof be == "function") {
                                        y.callback = null,
                                        S = y.priorityLevel;
                                        var Ne = be(y.expirationTime <= z);
                                        if (z = i.unstable_now(),
                                        typeof Ne == "function") {
                                            y.callback = Ne,
                                            F(z),
                                            Q = !0;
                                            break t
                                        }
                                        y === r(p) && u(p),
                                        F(z)
                                    } else
                                        u(p);
                                    y = r(p)
                                }
                                if (y !== null)
                                    Q = !0;
                                else {
                                    var C = r(x);
                                    C !== null && fe(W, C.startTime - z),
                                    Q = !1
                                }
                            }
                            break e
                        } finally {
                            y = null,
                            S = te,
                            w = !1
                        }
                        Q = void 0
                    }
                } finally {
                    Q ? K() : oe = !1
                }
            }
        }
        var K;
        if (typeof Y == "function")
            K = function() {
                Y(X)
            }
            ;
        else if (typeof MessageChannel < "u") {
            var ne = new MessageChannel
              , ue = ne.port2;
            ne.port1.onmessage = X,
            K = function() {
                ue.postMessage(null)
            }
        } else
            K = function() {
                M(X, 0)
            }
            ;
        function fe(z, Q) {
            I = M(function() {
                z(i.unstable_now())
            }, Q)
        }
        i.unstable_IdlePriority = 5,
        i.unstable_ImmediatePriority = 1,
        i.unstable_LowPriority = 4,
        i.unstable_NormalPriority = 3,
        i.unstable_Profiling = null,
        i.unstable_UserBlockingPriority = 2,
        i.unstable_cancelCallback = function(z) {
            z.callback = null
        }
        ,
        i.unstable_forceFrameRate = function(z) {
            0 > z || 125 < z ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : ye = 0 < z ? Math.floor(1e3 / z) : 5
        }
        ,
        i.unstable_getCurrentPriorityLevel = function() {
            return S
        }
        ,
        i.unstable_next = function(z) {
            switch (S) {
            case 1:
            case 2:
            case 3:
                var Q = 3;
                break;
            default:
                Q = S
            }
            var te = S;
            S = Q;
            try {
                return z()
            } finally {
                S = te
            }
        }
        ,
        i.unstable_requestPaint = function() {
            N = !0
        }
        ,
        i.unstable_runWithPriority = function(z, Q) {
            switch (z) {
            case 1:
            case 2:
            case 3:
            case 4:
            case 5:
                break;
            default:
                z = 3
            }
            var te = S;
            S = z;
            try {
                return Q()
            } finally {
                S = te
            }
        }
        ,
        i.unstable_scheduleCallback = function(z, Q, te) {
            var be = i.unstable_now();
            switch (typeof te == "object" && te !== null ? (te = te.delay,
            te = typeof te == "number" && 0 < te ? be + te : be) : te = be,
            z) {
            case 1:
                var Ne = -1;
                break;
            case 2:
                Ne = 250;
                break;
            case 5:
                Ne = 1073741823;
                break;
            case 4:
                Ne = 1e4;
                break;
            default:
                Ne = 5e3
            }
            return Ne = te + Ne,
            z = {
                id: b++,
                callback: Q,
                priorityLevel: z,
                startTime: te,
                expirationTime: Ne,
                sortIndex: -1
            },
            te > be ? (z.sortIndex = te,
            l(x, z),
            r(p) === null && z === r(x) && (T ? (k(I),
            I = -1) : T = !0,
            fe(W, te - be))) : (z.sortIndex = Ne,
            l(p, z),
            j || w || (j = !0,
            oe || (oe = !0,
            K()))),
            z
        }
        ,
        i.unstable_shouldYield = V,
        i.unstable_wrapCallback = function(z) {
            var Q = S;
            return function() {
                var te = S;
                S = Q;
                try {
                    return z.apply(this, arguments)
                } finally {
                    S = te
                }
            }
        }
    }
    )(Ru)),
    Ru
}
var ig;
function Kv() {
    return ig || (ig = 1,
    Ou.exports = Zv()),
    Ou.exports
}
var Lu = {
    exports: {}
}
  , nt = {};
var sg;
function Fv() {
    if (sg)
        return nt;
    sg = 1;
    var i = $u();
    function l(p) {
        var x = "https://react.dev/errors/" + p;
        if (1 < arguments.length) {
            x += "?args[]=" + encodeURIComponent(arguments[1]);
            for (var b = 2; b < arguments.length; b++)
                x += "&args[]=" + encodeURIComponent(arguments[b])
        }
        return "Minified React error #" + p + "; visit " + x + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings."
    }
    function r() {}
    var u = {
        d: {
            f: r,
            r: function() {
                throw Error(l(522))
            },
            D: r,
            C: r,
            L: r,
            m: r,
            X: r,
            S: r,
            M: r
        },
        p: 0,
        findDOMNode: null
    }
      , f = Symbol.for("react.portal");
    function d(p, x, b) {
        var y = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
        return {
            $$typeof: f,
            key: y == null ? null : "" + y,
            children: p,
            containerInfo: x,
            implementation: b
        }
    }
    var m = i.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
    function h(p, x) {
        if (p === "font")
            return "";
        if (typeof x == "string")
            return x === "use-credentials" ? x : ""
    }
    return nt.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = u,
    nt.createPortal = function(p, x) {
        var b = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
        if (!x || x.nodeType !== 1 && x.nodeType !== 9 && x.nodeType !== 11)
            throw Error(l(299));
        return d(p, x, null, b)
    }
    ,
    nt.flushSync = function(p) {
        var x = m.T
          , b = u.p;
        try {
            if (m.T = null,
            u.p = 2,
            p)
                return p()
        } finally {
            m.T = x,
            u.p = b,
            u.d.f()
        }
    }
    ,
    nt.preconnect = function(p, x) {
        typeof p == "string" && (x ? (x = x.crossOrigin,
        x = typeof x == "string" ? x === "use-credentials" ? x : "" : void 0) : x = null,
        u.d.C(p, x))
    }
    ,
    nt.prefetchDNS = function(p) {
        typeof p == "string" && u.d.D(p)
    }
    ,
    nt.preinit = function(p, x) {
        if (typeof p == "string" && x && typeof x.as == "string") {
            var b = x.as
              , y = h(b, x.crossOrigin)
              , S = typeof x.integrity == "string" ? x.integrity : void 0
              , w = typeof x.fetchPriority == "string" ? x.fetchPriority : void 0;
            b === "style" ? u.d.S(p, typeof x.precedence == "string" ? x.precedence : void 0, {
                crossOrigin: y,
                integrity: S,
                fetchPriority: w
            }) : b === "script" && u.d.X(p, {
                crossOrigin: y,
                integrity: S,
                fetchPriority: w,
                nonce: typeof x.nonce == "string" ? x.nonce : void 0
            })
        }
    }
    ,
    nt.preinitModule = function(p, x) {
        if (typeof p == "string")
            if (typeof x == "object" && x !== null) {
                if (x.as == null || x.as === "script") {
                    var b = h(x.as, x.crossOrigin);
                    u.d.M(p, {
                        crossOrigin: b,
                        integrity: typeof x.integrity == "string" ? x.integrity : void 0,
                        nonce: typeof x.nonce == "string" ? x.nonce : void 0
                    })
                }
            } else
                x == null && u.d.M(p)
    }
    ,
    nt.preload = function(p, x) {
        if (typeof p == "string" && typeof x == "object" && x !== null && typeof x.as == "string") {
            var b = x.as
              , y = h(b, x.crossOrigin);
            u.d.L(p, b, {
                crossOrigin: y,
                integrity: typeof x.integrity == "string" ? x.integrity : void 0,
                nonce: typeof x.nonce == "string" ? x.nonce : void 0,
                type: typeof x.type == "string" ? x.type : void 0,
                fetchPriority: typeof x.fetchPriority == "string" ? x.fetchPriority : void 0,
                referrerPolicy: typeof x.referrerPolicy == "string" ? x.referrerPolicy : void 0,
                imageSrcSet: typeof x.imageSrcSet == "string" ? x.imageSrcSet : void 0,
                imageSizes: typeof x.imageSizes == "string" ? x.imageSizes : void 0,
                media: typeof x.media == "string" ? x.media : void 0
            })
        }
    }
    ,
    nt.preloadModule = function(p, x) {
        if (typeof p == "string")
            if (x) {
                var b = h(x.as, x.crossOrigin);
                u.d.m(p, {
                    as: typeof x.as == "string" && x.as !== "script" ? x.as : void 0,
                    crossOrigin: b,
                    integrity: typeof x.integrity == "string" ? x.integrity : void 0
                })
            } else
                u.d.m(p)
    }
    ,
    nt.requestFormReset = function(p) {
        u.d.r(p)
    }
    ,
    nt.unstable_batchedUpdates = function(p, x) {
        return p(x)
    }
    ,
    nt.useFormState = function(p, x, b) {
        return m.H.useFormState(p, x, b)
    }
    ,
    nt.useFormStatus = function() {
        return m.H.useHostTransitionStatus()
    }
    ,
    nt.version = "19.2.4",
    nt
}
var rg;
function Jv() {
    if (rg)
        return Lu.exports;
    rg = 1;
    function i() {
        if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
            try {
                __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(i)
            } catch (l) {
                console.error(l)
            }
    }
    return i(),
    Lu.exports = Fv(),
    Lu.exports
}
var og;
function $v() {
    if (og)
        return Jl;
    og = 1;
    var i = Kv()
      , l = $u()
      , r = Jv();
    function u(e) {
        var t = "https://react.dev/errors/" + e;
        if (1 < arguments.length) {
            t += "?args[]=" + encodeURIComponent(arguments[1]);
            for (var n = 2; n < arguments.length; n++)
                t += "&args[]=" + encodeURIComponent(arguments[n])
        }
        return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings."
    }
    function f(e) {
        return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11)
    }
    function d(e) {
        var t = e
          , n = e;
        if (e.alternate)
            for (; t.return; )
                t = t.return;
        else {
            e = t;
            do
                t = e,
                (t.flags & 4098) !== 0 && (n = t.return),
                e = t.return;
            while (e)
        }
        return t.tag === 3 ? n : null
    }
    function m(e) {
        if (e.tag === 13) {
            var t = e.memoizedState;
            if (t === null && (e = e.alternate,
            e !== null && (t = e.memoizedState)),
            t !== null)
                return t.dehydrated
        }
        return null
    }
    function h(e) {
        if (e.tag === 31) {
            var t = e.memoizedState;
            if (t === null && (e = e.alternate,
            e !== null && (t = e.memoizedState)),
            t !== null)
                return t.dehydrated
        }
        return null
    }
    function p(e) {
        if (d(e) !== e)
            throw Error(u(188))
    }
    function x(e) {
        var t = e.alternate;
        if (!t) {
            if (t = d(e),
            t === null)
                throw Error(u(188));
            return t !== e ? null : e
        }
        for (var n = e, a = t; ; ) {
            var s = n.return;
            if (s === null)
                break;
            var c = s.alternate;
            if (c === null) {
                if (a = s.return,
                a !== null) {
                    n = a;
                    continue
                }
                break
            }
            if (s.child === c.child) {
                for (c = s.child; c; ) {
                    if (c === n)
                        return p(s),
                        e;
                    if (c === a)
                        return p(s),
                        t;
                    c = c.sibling
                }
                throw Error(u(188))
            }
            if (n.return !== a.return)
                n = s,
                a = c;
            else {
                for (var g = !1, v = s.child; v; ) {
                    if (v === n) {
                        g = !0,
                        n = s,
                        a = c;
                        break
                    }
                    if (v === a) {
                        g = !0,
                        a = s,
                        n = c;
                        break
                    }
                    v = v.sibling
                }
                if (!g) {
                    for (v = c.child; v; ) {
                        if (v === n) {
                            g = !0,
                            n = c,
                            a = s;
                            break
                        }
                        if (v === a) {
                            g = !0,
                            a = c,
                            n = s;
                            break
                        }
                        v = v.sibling
                    }
                    if (!g)
                        throw Error(u(189))
                }
            }
            if (n.alternate !== a)
                throw Error(u(190))
        }
        if (n.tag !== 3)
            throw Error(u(188));
        return n.stateNode.current === n ? e : t
    }
    function b(e) {
        var t = e.tag;
        if (t === 5 || t === 26 || t === 27 || t === 6)
            return e;
        for (e = e.child; e !== null; ) {
            if (t = b(e),
            t !== null)
                return t;
            e = e.sibling
        }
        return null
    }
    var y = Object.assign
      , S = Symbol.for("react.element")
      , w = Symbol.for("react.transitional.element")
      , j = Symbol.for("react.portal")
      , T = Symbol.for("react.fragment")
      , N = Symbol.for("react.strict_mode")
      , M = Symbol.for("react.profiler")
      , k = Symbol.for("react.consumer")
      , Y = Symbol.for("react.context")
      , F = Symbol.for("react.forward_ref")
      , W = Symbol.for("react.suspense")
      , oe = Symbol.for("react.suspense_list")
      , I = Symbol.for("react.memo")
      , ye = Symbol.for("react.lazy")
      , Ce = Symbol.for("react.activity")
      , V = Symbol.for("react.memo_cache_sentinel")
      , X = Symbol.iterator;
    function K(e) {
        return e === null || typeof e != "object" ? null : (e = X && e[X] || e["@@iterator"],
        typeof e == "function" ? e : null)
    }
    var ne = Symbol.for("react.client.reference");
    function ue(e) {
        if (e == null)
            return null;
        if (typeof e == "function")
            return e.$$typeof === ne ? null : e.displayName || e.name || null;
        if (typeof e == "string")
            return e;
        switch (e) {
        case T:
            return "Fragment";
        case M:
            return "Profiler";
        case N:
            return "StrictMode";
        case W:
            return "Suspense";
        case oe:
            return "SuspenseList";
        case Ce:
            return "Activity"
        }
        if (typeof e == "object")
            switch (e.$$typeof) {
            case j:
                return "Portal";
            case Y:
                return e.displayName || "Context";
            case k:
                return (e._context.displayName || "Context") + ".Consumer";
            case F:
                var t = e.render;
                return e = e.displayName,
                e || (e = t.displayName || t.name || "",
                e = e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef"),
                e;
            case I:
                return t = e.displayName || null,
                t !== null ? t : ue(e.type) || "Memo";
            case ye:
                t = e._payload,
                e = e._init;
                try {
                    return ue(e(t))
                } catch {}
            }
        return null
    }
    var fe = Array.isArray
      , z = l.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE
      , Q = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE
      , te = {
        pending: !1,
        data: null,
        method: null,
        action: null
    }
      , be = []
      , Ne = -1;
    function C(e) {
        return {
            current: e
        }
    }
    function H(e) {
        0 > Ne || (e.current = be[Ne],
        be[Ne] = null,
        Ne--)
    }
    function Z(e, t) {
        Ne++,
        be[Ne] = e.current,
        e.current = t
    }
    var J = C(null)
      , se = C(null)
      , de = C(null)
      , Ee = C(null);
    function at(e, t) {
        switch (Z(de, t),
        Z(se, e),
        Z(J, null),
        t.nodeType) {
        case 9:
        case 11:
            e = (e = t.documentElement) && (e = e.namespaceURI) ? Th(e) : 0;
            break;
        default:
            if (e = t.tagName,
            t = t.namespaceURI)
                t = Th(t),
                e = Ah(t, e);
            else
                switch (e) {
                case "svg":
                    e = 1;
                    break;
                case "math":
                    e = 2;
                    break;
                default:
                    e = 0
                }
        }
        H(J),
        Z(J, e)
    }
    function He() {
        H(J),
        H(se),
        H(de)
    }
    function Ia(e) {
        e.memoizedState !== null && Z(Ee, e);
        var t = J.current
          , n = Ah(t, e.type);
        t !== n && (Z(se, e),
        Z(J, n))
    }
    function ri(e) {
        se.current === e && (H(J),
        H(se)),
        Ee.current === e && (H(Ee),
        Gl._currentValue = te)
    }
    var Xs, ac;
    function Gn(e) {
        if (Xs === void 0)
            try {
                throw Error()
            } catch (n) {
                var t = n.stack.trim().match(/\n( *(at )?)/);
                Xs = t && t[1] || "",
                ac = -1 < n.stack.indexOf(`
    at`) ? " (<anonymous>)" : -1 < n.stack.indexOf("@") ? "@unknown:0:0" : ""
            }
        return `
` + Xs + e + ac
    }
    var Zs = !1;
    function Ks(e, t) {
        if (!e || Zs)
            return "";
        Zs = !0;
        var n = Error.prepareStackTrace;
        Error.prepareStackTrace = void 0;
        try {
            var a = {
                DetermineComponentFrameRoot: function() {
                    try {
                        if (t) {
                            var G = function() {
                                throw Error()
                            };
                            if (Object.defineProperty(G.prototype, "props", {
                                set: function() {
                                    throw Error()
                                }
                            }),
                            typeof Reflect == "object" && Reflect.construct) {
                                try {
                                    Reflect.construct(G, [])
                                } catch (D) {
                                    var L = D
                                }
                                Reflect.construct(e, [], G)
                            } else {
                                try {
                                    G.call()
                                } catch (D) {
                                    L = D
                                }
                                e.call(G.prototype)
                            }
                        } else {
                            try {
                                throw Error()
                            } catch (D) {
                                L = D
                            }
                            (G = e()) && typeof G.catch == "function" && G.catch(function() {})
                        }
                    } catch (D) {
                        if (D && L && typeof D.stack == "string")
                            return [D.stack, L.stack]
                    }
                    return [null, null]
                }
            };
            a.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
            var s = Object.getOwnPropertyDescriptor(a.DetermineComponentFrameRoot, "name");
            s && s.configurable && Object.defineProperty(a.DetermineComponentFrameRoot, "name", {
                value: "DetermineComponentFrameRoot"
            });
            var c = a.DetermineComponentFrameRoot()
              , g = c[0]
              , v = c[1];
            if (g && v) {
                var E = g.split(`
`)
                  , R = v.split(`
`);
                for (s = a = 0; a < E.length && !E[a].includes("DetermineComponentFrameRoot"); )
                    a++;
                for (; s < R.length && !R[s].includes("DetermineComponentFrameRoot"); )
                    s++;
                if (a === E.length || s === R.length)
                    for (a = E.length - 1,
                    s = R.length - 1; 1 <= a && 0 <= s && E[a] !== R[s]; )
                        s--;
                for (; 1 <= a && 0 <= s; a--,
                s--)
                    if (E[a] !== R[s]) {
                        if (a !== 1 || s !== 1)
                            do
                                if (a--,
                                s--,
                                0 > s || E[a] !== R[s]) {
                                    var q = `
` + E[a].replace(" at new ", " at ");
                                    return e.displayName && q.includes("<anonymous>") && (q = q.replace("<anonymous>", e.displayName)),
                                    q
                                }
                            while (1 <= a && 0 <= s);
                        break
                    }
            }
        } finally {
            Zs = !1,
            Error.prepareStackTrace = n
        }
        return (n = e ? e.displayName || e.name : "") ? Gn(n) : ""
    }
    function bp(e, t) {
        switch (e.tag) {
        case 26:
        case 27:
        case 5:
            return Gn(e.type);
        case 16:
            return Gn("Lazy");
        case 13:
            return e.child !== t && t !== null ? Gn("Suspense Fallback") : Gn("Suspense");
        case 19:
            return Gn("SuspenseList");
        case 0:
        case 15:
            return Ks(e.type, !1);
        case 11:
            return Ks(e.type.render, !1);
        case 1:
            return Ks(e.type, !0);
        case 31:
            return Gn("Activity");
        default:
            return ""
        }
    }
    function lc(e) {
        try {
            var t = ""
              , n = null;
            do
                t += bp(e, n),
                n = e,
                e = e.return;
            while (e);
            return t
        } catch (a) {
            return `
Error generating stack: ` + a.message + `
` + a.stack
        }
    }
    var Fs = Object.prototype.hasOwnProperty
      , Js = i.unstable_scheduleCallback
      , $s = i.unstable_cancelCallback
      , wp = i.unstable_shouldYield
      , Sp = i.unstable_requestPaint
      , dt = i.unstable_now
      , jp = i.unstable_getCurrentPriorityLevel
      , ic = i.unstable_ImmediatePriority
      , sc = i.unstable_UserBlockingPriority
      , oi = i.unstable_NormalPriority
      , Np = i.unstable_LowPriority
      , rc = i.unstable_IdlePriority
      , Ep = i.log
      , Cp = i.unstable_setDisableYieldValue
      , Pa = null
      , ht = null;
    function pn(e) {
        if (typeof Ep == "function" && Cp(e),
        ht && typeof ht.setStrictMode == "function")
            try {
                ht.setStrictMode(Pa, e)
            } catch {}
    }
    var mt = Math.clz32 ? Math.clz32 : Ap
      , _p = Math.log
      , Tp = Math.LN2;
    function Ap(e) {
        return e >>>= 0,
        e === 0 ? 32 : 31 - (_p(e) / Tp | 0) | 0
    }
    var ui = 256
      , ci = 262144
      , fi = 4194304;
    function Yn(e) {
        var t = e & 42;
        if (t !== 0)
            return t;
        switch (e & -e) {
        case 1:
            return 1;
        case 2:
            return 2;
        case 4:
            return 4;
        case 8:
            return 8;
        case 16:
            return 16;
        case 32:
            return 32;
        case 64:
            return 64;
        case 128:
            return 128;
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
            return e & 261888;
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
            return e & 3932160;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
            return e & 62914560;
        case 67108864:
            return 67108864;
        case 134217728:
            return 134217728;
        case 268435456:
            return 268435456;
        case 536870912:
            return 536870912;
        case 1073741824:
            return 0;
        default:
            return e
        }
    }
    function di(e, t, n) {
        var a = e.pendingLanes;
        if (a === 0)
            return 0;
        var s = 0
          , c = e.suspendedLanes
          , g = e.pingedLanes;
        e = e.warmLanes;
        var v = a & 134217727;
        return v !== 0 ? (a = v & ~c,
        a !== 0 ? s = Yn(a) : (g &= v,
        g !== 0 ? s = Yn(g) : n || (n = v & ~e,
        n !== 0 && (s = Yn(n))))) : (v = a & ~c,
        v !== 0 ? s = Yn(v) : g !== 0 ? s = Yn(g) : n || (n = a & ~e,
        n !== 0 && (s = Yn(n)))),
        s === 0 ? 0 : t !== 0 && t !== s && (t & c) === 0 && (c = s & -s,
        n = t & -t,
        c >= n || c === 32 && (n & 4194048) !== 0) ? t : s
    }
    function el(e, t) {
        return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0
    }
    function Op(e, t) {
        switch (e) {
        case 1:
        case 2:
        case 4:
        case 8:
        case 64:
            return t + 250;
        case 16:
        case 32:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
            return t + 5e3;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
            return -1;
        case 67108864:
        case 134217728:
        case 268435456:
        case 536870912:
        case 1073741824:
            return -1;
        default:
            return -1
        }
    }
    function oc() {
        var e = fi;
        return fi <<= 1,
        (fi & 62914560) === 0 && (fi = 4194304),
        e
    }
    function Ws(e) {
        for (var t = [], n = 0; 31 > n; n++)
            t.push(e);
        return t
    }
    function tl(e, t) {
        e.pendingLanes |= t,
        t !== 268435456 && (e.suspendedLanes = 0,
        e.pingedLanes = 0,
        e.warmLanes = 0)
    }
    function Rp(e, t, n, a, s, c) {
        var g = e.pendingLanes;
        e.pendingLanes = n,
        e.suspendedLanes = 0,
        e.pingedLanes = 0,
        e.warmLanes = 0,
        e.expiredLanes &= n,
        e.entangledLanes &= n,
        e.errorRecoveryDisabledLanes &= n,
        e.shellSuspendCounter = 0;
        var v = e.entanglements
          , E = e.expirationTimes
          , R = e.hiddenUpdates;
        for (n = g & ~n; 0 < n; ) {
            var q = 31 - mt(n)
              , G = 1 << q;
            v[q] = 0,
            E[q] = -1;
            var L = R[q];
            if (L !== null)
                for (R[q] = null,
                q = 0; q < L.length; q++) {
                    var D = L[q];
                    D !== null && (D.lane &= -536870913)
                }
            n &= ~G
        }
        a !== 0 && uc(e, a, 0),
        c !== 0 && s === 0 && e.tag !== 0 && (e.suspendedLanes |= c & ~(g & ~t))
    }
    function uc(e, t, n) {
        e.pendingLanes |= t,
        e.suspendedLanes &= ~t;
        var a = 31 - mt(t);
        e.entangledLanes |= t,
        e.entanglements[a] = e.entanglements[a] | 1073741824 | n & 261930
    }
    function cc(e, t) {
        var n = e.entangledLanes |= t;
        for (e = e.entanglements; n; ) {
            var a = 31 - mt(n)
              , s = 1 << a;
            s & t | e[a] & t && (e[a] |= t),
            n &= ~s
        }
    }
    function fc(e, t) {
        var n = t & -t;
        return n = (n & 42) !== 0 ? 1 : Is(n),
        (n & (e.suspendedLanes | t)) !== 0 ? 0 : n
    }
    function Is(e) {
        switch (e) {
        case 2:
            e = 1;
            break;
        case 8:
            e = 4;
            break;
        case 32:
            e = 16;
            break;
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
            e = 128;
            break;
        case 268435456:
            e = 134217728;
            break;
        default:
            e = 0
        }
        return e
    }
    function Ps(e) {
        return e &= -e,
        2 < e ? 8 < e ? (e & 134217727) !== 0 ? 32 : 268435456 : 8 : 2
    }
    function dc() {
        var e = Q.p;
        return e !== 0 ? e : (e = window.event,
        e === void 0 ? 32 : Ih(e.type))
    }
    function hc(e, t) {
        var n = Q.p;
        try {
            return Q.p = e,
            t()
        } finally {
            Q.p = n
        }
    }
    var xn = Math.random().toString(36).slice(2)
      , $e = "__reactFiber$" + xn
      , it = "__reactProps$" + xn
      , sa = "__reactContainer$" + xn
      , er = "__reactEvents$" + xn
      , Lp = "__reactListeners$" + xn
      , Mp = "__reactHandles$" + xn
      , mc = "__reactResources$" + xn
      , nl = "__reactMarker$" + xn;
    function tr(e) {
        delete e[$e],
        delete e[it],
        delete e[er],
        delete e[Lp],
        delete e[Mp]
    }
    function ra(e) {
        var t = e[$e];
        if (t)
            return t;
        for (var n = e.parentNode; n; ) {
            if (t = n[sa] || n[$e]) {
                if (n = t.alternate,
                t.child !== null || n !== null && n.child !== null)
                    for (e = Uh(e); e !== null; ) {
                        if (n = e[$e])
                            return n;
                        e = Uh(e)
                    }
                return t
            }
            e = n,
            n = e.parentNode
        }
        return null
    }
    function oa(e) {
        if (e = e[$e] || e[sa]) {
            var t = e.tag;
            if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3)
                return e
        }
        return null
    }
    function al(e) {
        var t = e.tag;
        if (t === 5 || t === 26 || t === 27 || t === 6)
            return e.stateNode;
        throw Error(u(33))
    }
    function ua(e) {
        var t = e[mc];
        return t || (t = e[mc] = {
            hoistableStyles: new Map,
            hoistableScripts: new Map
        }),
        t
    }
    function Ke(e) {
        e[nl] = !0
    }
    var gc = new Set
      , pc = {};
    function Vn(e, t) {
        ca(e, t),
        ca(e + "Capture", t)
    }
    function ca(e, t) {
        for (pc[e] = t,
        e = 0; e < t.length; e++)
            gc.add(t[e])
    }
    var Dp = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$")
      , xc = {}
      , yc = {};
    function zp(e) {
        return Fs.call(yc, e) ? !0 : Fs.call(xc, e) ? !1 : Dp.test(e) ? yc[e] = !0 : (xc[e] = !0,
        !1)
    }
    function hi(e, t, n) {
        if (zp(t))
            if (n === null)
                e.removeAttribute(t);
            else {
                switch (typeof n) {
                case "undefined":
                case "function":
                case "symbol":
                    e.removeAttribute(t);
                    return;
                case "boolean":
                    var a = t.toLowerCase().slice(0, 5);
                    if (a !== "data-" && a !== "aria-") {
                        e.removeAttribute(t);
                        return
                    }
                }
                e.setAttribute(t, "" + n)
            }
    }
    function mi(e, t, n) {
        if (n === null)
            e.removeAttribute(t);
        else {
            switch (typeof n) {
            case "undefined":
            case "function":
            case "symbol":
            case "boolean":
                e.removeAttribute(t);
                return
            }
            e.setAttribute(t, "" + n)
        }
    }
    function $t(e, t, n, a) {
        if (a === null)
            e.removeAttribute(n);
        else {
            switch (typeof a) {
            case "undefined":
            case "function":
            case "symbol":
            case "boolean":
                e.removeAttribute(n);
                return
            }
            e.setAttributeNS(t, n, "" + a)
        }
    }
    function St(e) {
        switch (typeof e) {
        case "bigint":
        case "boolean":
        case "number":
        case "string":
        case "undefined":
            return e;
        case "object":
            return e;
        default:
            return ""
        }
    }
    function vc(e) {
        var t = e.type;
        return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio")
    }
    function Up(e, t, n) {
        var a = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
        if (!e.hasOwnProperty(t) && typeof a < "u" && typeof a.get == "function" && typeof a.set == "function") {
            var s = a.get
              , c = a.set;
            return Object.defineProperty(e, t, {
                configurable: !0,
                get: function() {
                    return s.call(this)
                },
                set: function(g) {
                    n = "" + g,
                    c.call(this, g)
                }
            }),
            Object.defineProperty(e, t, {
                enumerable: a.enumerable
            }),
            {
                getValue: function() {
                    return n
                },
                setValue: function(g) {
                    n = "" + g
                },
                stopTracking: function() {
                    e._valueTracker = null,
                    delete e[t]
                }
            }
        }
    }
    function nr(e) {
        if (!e._valueTracker) {
            var t = vc(e) ? "checked" : "value";
            e._valueTracker = Up(e, t, "" + e[t])
        }
    }
    function bc(e) {
        if (!e)
            return !1;
        var t = e._valueTracker;
        if (!t)
            return !0;
        var n = t.getValue()
          , a = "";
        return e && (a = vc(e) ? e.checked ? "true" : "false" : e.value),
        e = a,
        e !== n ? (t.setValue(e),
        !0) : !1
    }
    function gi(e) {
        if (e = e || (typeof document < "u" ? document : void 0),
        typeof e > "u")
            return null;
        try {
            return e.activeElement || e.body
        } catch {
            return e.body
        }
    }
    var qp = /[\n"\\]/g;
    function jt(e) {
        return e.replace(qp, function(t) {
            return "\\" + t.charCodeAt(0).toString(16) + " "
        })
    }
    function ar(e, t, n, a, s, c, g, v) {
        e.name = "",
        g != null && typeof g != "function" && typeof g != "symbol" && typeof g != "boolean" ? e.type = g : e.removeAttribute("type"),
        t != null ? g === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + St(t)) : e.value !== "" + St(t) && (e.value = "" + St(t)) : g !== "submit" && g !== "reset" || e.removeAttribute("value"),
        t != null ? lr(e, g, St(t)) : n != null ? lr(e, g, St(n)) : a != null && e.removeAttribute("value"),
        s == null && c != null && (e.defaultChecked = !!c),
        s != null && (e.checked = s && typeof s != "function" && typeof s != "symbol"),
        v != null && typeof v != "function" && typeof v != "symbol" && typeof v != "boolean" ? e.name = "" + St(v) : e.removeAttribute("name")
    }
    function wc(e, t, n, a, s, c, g, v) {
        if (c != null && typeof c != "function" && typeof c != "symbol" && typeof c != "boolean" && (e.type = c),
        t != null || n != null) {
            if (!(c !== "submit" && c !== "reset" || t != null)) {
                nr(e);
                return
            }
            n = n != null ? "" + St(n) : "",
            t = t != null ? "" + St(t) : n,
            v || t === e.value || (e.value = t),
            e.defaultValue = t
        }
        a = a ?? s,
        a = typeof a != "function" && typeof a != "symbol" && !!a,
        e.checked = v ? e.checked : !!a,
        e.defaultChecked = !!a,
        g != null && typeof g != "function" && typeof g != "symbol" && typeof g != "boolean" && (e.name = g),
        nr(e)
    }
    function lr(e, t, n) {
        t === "number" && gi(e.ownerDocument) === e || e.defaultValue === "" + n || (e.defaultValue = "" + n)
    }
    function fa(e, t, n, a) {
        if (e = e.options,
        t) {
            t = {};
            for (var s = 0; s < n.length; s++)
                t["$" + n[s]] = !0;
            for (n = 0; n < e.length; n++)
                s = t.hasOwnProperty("$" + e[n].value),
                e[n].selected !== s && (e[n].selected = s),
                s && a && (e[n].defaultSelected = !0)
        } else {
            for (n = "" + St(n),
            t = null,
            s = 0; s < e.length; s++) {
                if (e[s].value === n) {
                    e[s].selected = !0,
                    a && (e[s].defaultSelected = !0);
                    return
                }
                t !== null || e[s].disabled || (t = e[s])
            }
            t !== null && (t.selected = !0)
        }
    }
    function Sc(e, t, n) {
        if (t != null && (t = "" + St(t),
        t !== e.value && (e.value = t),
        n == null)) {
            e.defaultValue !== t && (e.defaultValue = t);
            return
        }
        e.defaultValue = n != null ? "" + St(n) : ""
    }
    function jc(e, t, n, a) {
        if (t == null) {
            if (a != null) {
                if (n != null)
                    throw Error(u(92));
                if (fe(a)) {
                    if (1 < a.length)
                        throw Error(u(93));
                    a = a[0]
                }
                n = a
            }
            n == null && (n = ""),
            t = n
        }
        n = St(t),
        e.defaultValue = n,
        a = e.textContent,
        a === n && a !== "" && a !== null && (e.value = a),
        nr(e)
    }
    function da(e, t) {
        if (t) {
            var n = e.firstChild;
            if (n && n === e.lastChild && n.nodeType === 3) {
                n.nodeValue = t;
                return
            }
        }
        e.textContent = t
    }
    var Hp = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
    function Nc(e, t, n) {
        var a = t.indexOf("--") === 0;
        n == null || typeof n == "boolean" || n === "" ? a ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : a ? e.setProperty(t, n) : typeof n != "number" || n === 0 || Hp.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px"
    }
    function Ec(e, t, n) {
        if (t != null && typeof t != "object")
            throw Error(u(62));
        if (e = e.style,
        n != null) {
            for (var a in n)
                !n.hasOwnProperty(a) || t != null && t.hasOwnProperty(a) || (a.indexOf("--") === 0 ? e.setProperty(a, "") : a === "float" ? e.cssFloat = "" : e[a] = "");
            for (var s in t)
                a = t[s],
                t.hasOwnProperty(s) && n[s] !== a && Nc(e, s, a)
        } else
            for (var c in t)
                t.hasOwnProperty(c) && Nc(e, c, t[c])
    }
    function ir(e) {
        if (e.indexOf("-") === -1)
            return !1;
        switch (e) {
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
            return !1;
        default:
            return !0
        }
    }
    var Bp = new Map([["acceptCharset", "accept-charset"], ["htmlFor", "for"], ["httpEquiv", "http-equiv"], ["crossOrigin", "crossorigin"], ["accentHeight", "accent-height"], ["alignmentBaseline", "alignment-baseline"], ["arabicForm", "arabic-form"], ["baselineShift", "baseline-shift"], ["capHeight", "cap-height"], ["clipPath", "clip-path"], ["clipRule", "clip-rule"], ["colorInterpolation", "color-interpolation"], ["colorInterpolationFilters", "color-interpolation-filters"], ["colorProfile", "color-profile"], ["colorRendering", "color-rendering"], ["dominantBaseline", "dominant-baseline"], ["enableBackground", "enable-background"], ["fillOpacity", "fill-opacity"], ["fillRule", "fill-rule"], ["floodColor", "flood-color"], ["floodOpacity", "flood-opacity"], ["fontFamily", "font-family"], ["fontSize", "font-size"], ["fontSizeAdjust", "font-size-adjust"], ["fontStretch", "font-stretch"], ["fontStyle", "font-style"], ["fontVariant", "font-variant"], ["fontWeight", "font-weight"], ["glyphName", "glyph-name"], ["glyphOrientationHorizontal", "glyph-orientation-horizontal"], ["glyphOrientationVertical", "glyph-orientation-vertical"], ["horizAdvX", "horiz-adv-x"], ["horizOriginX", "horiz-origin-x"], ["imageRendering", "image-rendering"], ["letterSpacing", "letter-spacing"], ["lightingColor", "lighting-color"], ["markerEnd", "marker-end"], ["markerMid", "marker-mid"], ["markerStart", "marker-start"], ["overlinePosition", "overline-position"], ["overlineThickness", "overline-thickness"], ["paintOrder", "paint-order"], ["panose-1", "panose-1"], ["pointerEvents", "pointer-events"], ["renderingIntent", "rendering-intent"], ["shapeRendering", "shape-rendering"], ["stopColor", "stop-color"], ["stopOpacity", "stop-opacity"], ["strikethroughPosition", "strikethrough-position"], ["strikethroughThickness", "strikethrough-thickness"], ["strokeDasharray", "stroke-dasharray"], ["strokeDashoffset", "stroke-dashoffset"], ["strokeLinecap", "stroke-linecap"], ["strokeLinejoin", "stroke-linejoin"], ["strokeMiterlimit", "stroke-miterlimit"], ["strokeOpacity", "stroke-opacity"], ["strokeWidth", "stroke-width"], ["textAnchor", "text-anchor"], ["textDecoration", "text-decoration"], ["textRendering", "text-rendering"], ["transformOrigin", "transform-origin"], ["underlinePosition", "underline-position"], ["underlineThickness", "underline-thickness"], ["unicodeBidi", "unicode-bidi"], ["unicodeRange", "unicode-range"], ["unitsPerEm", "units-per-em"], ["vAlphabetic", "v-alphabetic"], ["vHanging", "v-hanging"], ["vIdeographic", "v-ideographic"], ["vMathematical", "v-mathematical"], ["vectorEffect", "vector-effect"], ["vertAdvY", "vert-adv-y"], ["vertOriginX", "vert-origin-x"], ["vertOriginY", "vert-origin-y"], ["wordSpacing", "word-spacing"], ["writingMode", "writing-mode"], ["xmlnsXlink", "xmlns:xlink"], ["xHeight", "x-height"]])
      , kp = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
    function pi(e) {
        return kp.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e
    }
    function Wt() {}
    var sr = null;
    function rr(e) {
        return e = e.target || e.srcElement || window,
        e.correspondingUseElement && (e = e.correspondingUseElement),
        e.nodeType === 3 ? e.parentNode : e
    }
    var ha = null
      , ma = null;
    function Cc(e) {
        var t = oa(e);
        if (t && (e = t.stateNode)) {
            var n = e[it] || null;
            e: switch (e = t.stateNode,
            t.type) {
            case "input":
                if (ar(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name),
                t = n.name,
                n.type === "radio" && t != null) {
                    for (n = e; n.parentNode; )
                        n = n.parentNode;
                    for (n = n.querySelectorAll('input[name="' + jt("" + t) + '"][type="radio"]'),
                    t = 0; t < n.length; t++) {
                        var a = n[t];
                        if (a !== e && a.form === e.form) {
                            var s = a[it] || null;
                            if (!s)
                                throw Error(u(90));
                            ar(a, s.value, s.defaultValue, s.defaultValue, s.checked, s.defaultChecked, s.type, s.name)
                        }
                    }
                    for (t = 0; t < n.length; t++)
                        a = n[t],
                        a.form === e.form && bc(a)
                }
                break e;
            case "textarea":
                Sc(e, n.value, n.defaultValue);
                break e;
            case "select":
                t = n.value,
                t != null && fa(e, !!n.multiple, t, !1)
            }
        }
    }
    var or = !1;
    function _c(e, t, n) {
        if (or)
            return e(t, n);
        or = !0;
        try {
            var a = e(t);
            return a
        } finally {
            if (or = !1,
            (ha !== null || ma !== null) && (as(),
            ha && (t = ha,
            e = ma,
            ma = ha = null,
            Cc(t),
            e)))
                for (t = 0; t < e.length; t++)
                    Cc(e[t])
        }
    }
    function ll(e, t) {
        var n = e.stateNode;
        if (n === null)
            return null;
        var a = n[it] || null;
        if (a === null)
            return null;
        n = a[t];
        e: switch (t) {
        case "onClick":
        case "onClickCapture":
        case "onDoubleClick":
        case "onDoubleClickCapture":
        case "onMouseDown":
        case "onMouseDownCapture":
        case "onMouseMove":
        case "onMouseMoveCapture":
        case "onMouseUp":
        case "onMouseUpCapture":
        case "onMouseEnter":
            (a = !a.disabled) || (e = e.type,
            a = !(e === "button" || e === "input" || e === "select" || e === "textarea")),
            e = !a;
            break e;
        default:
            e = !1
        }
        if (e)
            return null;
        if (n && typeof n != "function")
            throw Error(u(231, t, typeof n));
        return n
    }
    var It = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u")
      , ur = !1;
    if (It)
        try {
            var il = {};
            Object.defineProperty(il, "passive", {
                get: function() {
                    ur = !0
                }
            }),
            window.addEventListener("test", il, il),
            window.removeEventListener("test", il, il)
        } catch {
            ur = !1
        }
    var yn = null
      , cr = null
      , xi = null;
    function Tc() {
        if (xi)
            return xi;
        var e, t = cr, n = t.length, a, s = "value"in yn ? yn.value : yn.textContent, c = s.length;
        for (e = 0; e < n && t[e] === s[e]; e++)
            ;
        var g = n - e;
        for (a = 1; a <= g && t[n - a] === s[c - a]; a++)
            ;
        return xi = s.slice(e, 1 < a ? 1 - a : void 0)
    }
    function yi(e) {
        var t = e.keyCode;
        return "charCode"in e ? (e = e.charCode,
        e === 0 && t === 13 && (e = 13)) : e = t,
        e === 10 && (e = 13),
        32 <= e || e === 13 ? e : 0
    }
    function vi() {
        return !0
    }
    function Ac() {
        return !1
    }
    function st(e) {
        function t(n, a, s, c, g) {
            this._reactName = n,
            this._targetInst = s,
            this.type = a,
            this.nativeEvent = c,
            this.target = g,
            this.currentTarget = null;
            for (var v in e)
                e.hasOwnProperty(v) && (n = e[v],
                this[v] = n ? n(c) : c[v]);
            return this.isDefaultPrevented = (c.defaultPrevented != null ? c.defaultPrevented : c.returnValue === !1) ? vi : Ac,
            this.isPropagationStopped = Ac,
            this
        }
        return y(t.prototype, {
            preventDefault: function() {
                this.defaultPrevented = !0;
                var n = this.nativeEvent;
                n && (n.preventDefault ? n.preventDefault() : typeof n.returnValue != "unknown" && (n.returnValue = !1),
                this.isDefaultPrevented = vi)
            },
            stopPropagation: function() {
                var n = this.nativeEvent;
                n && (n.stopPropagation ? n.stopPropagation() : typeof n.cancelBubble != "unknown" && (n.cancelBubble = !0),
                this.isPropagationStopped = vi)
            },
            persist: function() {},
            isPersistent: vi
        }),
        t
    }
    var Qn = {
        eventPhase: 0,
        bubbles: 0,
        cancelable: 0,
        timeStamp: function(e) {
            return e.timeStamp || Date.now()
        },
        defaultPrevented: 0,
        isTrusted: 0
    }, bi = st(Qn), sl = y({}, Qn, {
        view: 0,
        detail: 0
    }), Gp = st(sl), fr, dr, rl, wi = y({}, sl, {
        screenX: 0,
        screenY: 0,
        clientX: 0,
        clientY: 0,
        pageX: 0,
        pageY: 0,
        ctrlKey: 0,
        shiftKey: 0,
        altKey: 0,
        metaKey: 0,
        getModifierState: mr,
        button: 0,
        buttons: 0,
        relatedTarget: function(e) {
            return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget
        },
        movementX: function(e) {
            return "movementX"in e ? e.movementX : (e !== rl && (rl && e.type === "mousemove" ? (fr = e.screenX - rl.screenX,
            dr = e.screenY - rl.screenY) : dr = fr = 0,
            rl = e),
            fr)
        },
        movementY: function(e) {
            return "movementY"in e ? e.movementY : dr
        }
    }), Oc = st(wi), Yp = y({}, wi, {
        dataTransfer: 0
    }), Vp = st(Yp), Qp = y({}, sl, {
        relatedTarget: 0
    }), hr = st(Qp), Xp = y({}, Qn, {
        animationName: 0,
        elapsedTime: 0,
        pseudoElement: 0
    }), Zp = st(Xp), Kp = y({}, Qn, {
        clipboardData: function(e) {
            return "clipboardData"in e ? e.clipboardData : window.clipboardData
        }
    }), Fp = st(Kp), Jp = y({}, Qn, {
        data: 0
    }), Rc = st(Jp), $p = {
        Esc: "Escape",
        Spacebar: " ",
        Left: "ArrowLeft",
        Up: "ArrowUp",
        Right: "ArrowRight",
        Down: "ArrowDown",
        Del: "Delete",
        Win: "OS",
        Menu: "ContextMenu",
        Apps: "ContextMenu",
        Scroll: "ScrollLock",
        MozPrintableKey: "Unidentified"
    }, Wp = {
        8: "Backspace",
        9: "Tab",
        12: "Clear",
        13: "Enter",
        16: "Shift",
        17: "Control",
        18: "Alt",
        19: "Pause",
        20: "CapsLock",
        27: "Escape",
        32: " ",
        33: "PageUp",
        34: "PageDown",
        35: "End",
        36: "Home",
        37: "ArrowLeft",
        38: "ArrowUp",
        39: "ArrowRight",
        40: "ArrowDown",
        45: "Insert",
        46: "Delete",
        112: "F1",
        113: "F2",
        114: "F3",
        115: "F4",
        116: "F5",
        117: "F6",
        118: "F7",
        119: "F8",
        120: "F9",
        121: "F10",
        122: "F11",
        123: "F12",
        144: "NumLock",
        145: "ScrollLock",
        224: "Meta"
    }, Ip = {
        Alt: "altKey",
        Control: "ctrlKey",
        Meta: "metaKey",
        Shift: "shiftKey"
    };
    function Pp(e) {
        var t = this.nativeEvent;
        return t.getModifierState ? t.getModifierState(e) : (e = Ip[e]) ? !!t[e] : !1
    }
    function mr() {
        return Pp
    }
    var e0 = y({}, sl, {
        key: function(e) {
            if (e.key) {
                var t = $p[e.key] || e.key;
                if (t !== "Unidentified")
                    return t
            }
            return e.type === "keypress" ? (e = yi(e),
            e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Wp[e.keyCode] || "Unidentified" : ""
        },
        code: 0,
        location: 0,
        ctrlKey: 0,
        shiftKey: 0,
        altKey: 0,
        metaKey: 0,
        repeat: 0,
        locale: 0,
        getModifierState: mr,
        charCode: function(e) {
            return e.type === "keypress" ? yi(e) : 0
        },
        keyCode: function(e) {
            return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0
        },
        which: function(e) {
            return e.type === "keypress" ? yi(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0
        }
    })
      , t0 = st(e0)
      , n0 = y({}, wi, {
        pointerId: 0,
        width: 0,
        height: 0,
        pressure: 0,
        tangentialPressure: 0,
        tiltX: 0,
        tiltY: 0,
        twist: 0,
        pointerType: 0,
        isPrimary: 0
    })
      , Lc = st(n0)
      , a0 = y({}, sl, {
        touches: 0,
        targetTouches: 0,
        changedTouches: 0,
        altKey: 0,
        metaKey: 0,
        ctrlKey: 0,
        shiftKey: 0,
        getModifierState: mr
    })
      , l0 = st(a0)
      , i0 = y({}, Qn, {
        propertyName: 0,
        elapsedTime: 0,
        pseudoElement: 0
    })
      , s0 = st(i0)
      , r0 = y({}, wi, {
        deltaX: function(e) {
            return "deltaX"in e ? e.deltaX : "wheelDeltaX"in e ? -e.wheelDeltaX : 0
        },
        deltaY: function(e) {
            return "deltaY"in e ? e.deltaY : "wheelDeltaY"in e ? -e.wheelDeltaY : "wheelDelta"in e ? -e.wheelDelta : 0
        },
        deltaZ: 0,
        deltaMode: 0
    })
      , o0 = st(r0)
      , u0 = y({}, Qn, {
        newState: 0,
        oldState: 0
    })
      , c0 = st(u0)
      , f0 = [9, 13, 27, 32]
      , gr = It && "CompositionEvent"in window
      , ol = null;
    It && "documentMode"in document && (ol = document.documentMode);
    var d0 = It && "TextEvent"in window && !ol
      , Mc = It && (!gr || ol && 8 < ol && 11 >= ol)
      , Dc = " "
      , zc = !1;
    function Uc(e, t) {
        switch (e) {
        case "keyup":
            return f0.indexOf(t.keyCode) !== -1;
        case "keydown":
            return t.keyCode !== 229;
        case "keypress":
        case "mousedown":
        case "focusout":
            return !0;
        default:
            return !1
        }
    }
    function qc(e) {
        return e = e.detail,
        typeof e == "object" && "data"in e ? e.data : null
    }
    var ga = !1;
    function h0(e, t) {
        switch (e) {
        case "compositionend":
            return qc(t);
        case "keypress":
            return t.which !== 32 ? null : (zc = !0,
            Dc);
        case "textInput":
            return e = t.data,
            e === Dc && zc ? null : e;
        default:
            return null
        }
    }
    function m0(e, t) {
        if (ga)
            return e === "compositionend" || !gr && Uc(e, t) ? (e = Tc(),
            xi = cr = yn = null,
            ga = !1,
            e) : null;
        switch (e) {
        case "paste":
            return null;
        case "keypress":
            if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
                if (t.char && 1 < t.char.length)
                    return t.char;
                if (t.which)
                    return String.fromCharCode(t.which)
            }
            return null;
        case "compositionend":
            return Mc && t.locale !== "ko" ? null : t.data;
        default:
            return null
        }
    }
    var g0 = {
        color: !0,
        date: !0,
        datetime: !0,
        "datetime-local": !0,
        email: !0,
        month: !0,
        number: !0,
        password: !0,
        range: !0,
        search: !0,
        tel: !0,
        text: !0,
        time: !0,
        url: !0,
        week: !0
    };
    function Hc(e) {
        var t = e && e.nodeName && e.nodeName.toLowerCase();
        return t === "input" ? !!g0[e.type] : t === "textarea"
    }
    function Bc(e, t, n, a) {
        ha ? ma ? ma.push(a) : ma = [a] : ha = a,
        t = cs(t, "onChange"),
        0 < t.length && (n = new bi("onChange","change",null,n,a),
        e.push({
            event: n,
            listeners: t
        }))
    }
    var ul = null
      , cl = null;
    function p0(e) {
        Sh(e, 0)
    }
    function Si(e) {
        var t = al(e);
        if (bc(t))
            return e
    }
    function kc(e, t) {
        if (e === "change")
            return t
    }
    var Gc = !1;
    if (It) {
        var pr;
        if (It) {
            var xr = "oninput"in document;
            if (!xr) {
                var Yc = document.createElement("div");
                Yc.setAttribute("oninput", "return;"),
                xr = typeof Yc.oninput == "function"
            }
            pr = xr
        } else
            pr = !1;
        Gc = pr && (!document.documentMode || 9 < document.documentMode)
    }
    function Vc() {
        ul && (ul.detachEvent("onpropertychange", Qc),
        cl = ul = null)
    }
    function Qc(e) {
        if (e.propertyName === "value" && Si(cl)) {
            var t = [];
            Bc(t, cl, e, rr(e)),
            _c(p0, t)
        }
    }
    function x0(e, t, n) {
        e === "focusin" ? (Vc(),
        ul = t,
        cl = n,
        ul.attachEvent("onpropertychange", Qc)) : e === "focusout" && Vc()
    }
    function y0(e) {
        if (e === "selectionchange" || e === "keyup" || e === "keydown")
            return Si(cl)
    }
    function v0(e, t) {
        if (e === "click")
            return Si(t)
    }
    function b0(e, t) {
        if (e === "input" || e === "change")
            return Si(t)
    }
    function w0(e, t) {
        return e === t && (e !== 0 || 1 / e === 1 / t) || e !== e && t !== t
    }
    var gt = typeof Object.is == "function" ? Object.is : w0;
    function fl(e, t) {
        if (gt(e, t))
            return !0;
        if (typeof e != "object" || e === null || typeof t != "object" || t === null)
            return !1;
        var n = Object.keys(e)
          , a = Object.keys(t);
        if (n.length !== a.length)
            return !1;
        for (a = 0; a < n.length; a++) {
            var s = n[a];
            if (!Fs.call(t, s) || !gt(e[s], t[s]))
                return !1
        }
        return !0
    }
    function Xc(e) {
        for (; e && e.firstChild; )
            e = e.firstChild;
        return e
    }
    function Zc(e, t) {
        var n = Xc(e);
        e = 0;
        for (var a; n; ) {
            if (n.nodeType === 3) {
                if (a = e + n.textContent.length,
                e <= t && a >= t)
                    return {
                        node: n,
                        offset: t - e
                    };
                e = a
            }
            e: {
                for (; n; ) {
                    if (n.nextSibling) {
                        n = n.nextSibling;
                        break e
                    }
                    n = n.parentNode
                }
                n = void 0
            }
            n = Xc(n)
        }
    }
    function Kc(e, t) {
        return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Kc(e, t.parentNode) : "contains"in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1
    }
    function Fc(e) {
        e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
        for (var t = gi(e.document); t instanceof e.HTMLIFrameElement; ) {
            try {
                var n = typeof t.contentWindow.location.href == "string"
            } catch {
                n = !1
            }
            if (n)
                e = t.contentWindow;
            else
                break;
            t = gi(e.document)
        }
        return t
    }
    function yr(e) {
        var t = e && e.nodeName && e.nodeName.toLowerCase();
        return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true")
    }
    var S0 = It && "documentMode"in document && 11 >= document.documentMode
      , pa = null
      , vr = null
      , dl = null
      , br = !1;
    function Jc(e, t, n) {
        var a = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
        br || pa == null || pa !== gi(a) || (a = pa,
        "selectionStart"in a && yr(a) ? a = {
            start: a.selectionStart,
            end: a.selectionEnd
        } : (a = (a.ownerDocument && a.ownerDocument.defaultView || window).getSelection(),
        a = {
            anchorNode: a.anchorNode,
            anchorOffset: a.anchorOffset,
            focusNode: a.focusNode,
            focusOffset: a.focusOffset
        }),
        dl && fl(dl, a) || (dl = a,
        a = cs(vr, "onSelect"),
        0 < a.length && (t = new bi("onSelect","select",null,t,n),
        e.push({
            event: t,
            listeners: a
        }),
        t.target = pa)))
    }
    function Xn(e, t) {
        var n = {};
        return n[e.toLowerCase()] = t.toLowerCase(),
        n["Webkit" + e] = "webkit" + t,
        n["Moz" + e] = "moz" + t,
        n
    }
    var xa = {
        animationend: Xn("Animation", "AnimationEnd"),
        animationiteration: Xn("Animation", "AnimationIteration"),
        animationstart: Xn("Animation", "AnimationStart"),
        transitionrun: Xn("Transition", "TransitionRun"),
        transitionstart: Xn("Transition", "TransitionStart"),
        transitioncancel: Xn("Transition", "TransitionCancel"),
        transitionend: Xn("Transition", "TransitionEnd")
    }
      , wr = {}
      , $c = {};
    It && ($c = document.createElement("div").style,
    "AnimationEvent"in window || (delete xa.animationend.animation,
    delete xa.animationiteration.animation,
    delete xa.animationstart.animation),
    "TransitionEvent"in window || delete xa.transitionend.transition);
    function Zn(e) {
        if (wr[e])
            return wr[e];
        if (!xa[e])
            return e;
        var t = xa[e], n;
        for (n in t)
            if (t.hasOwnProperty(n) && n in $c)
                return wr[e] = t[n];
        return e
    }
    var Wc = Zn("animationend")
      , Ic = Zn("animationiteration")
      , Pc = Zn("animationstart")
      , j0 = Zn("transitionrun")
      , N0 = Zn("transitionstart")
      , E0 = Zn("transitioncancel")
      , ef = Zn("transitionend")
      , tf = new Map
      , Sr = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
    Sr.push("scrollEnd");
    function Mt(e, t) {
        tf.set(e, t),
        Vn(t, [e])
    }
    var ji = typeof reportError == "function" ? reportError : function(e) {
        if (typeof window == "object" && typeof window.ErrorEvent == "function") {
            var t = new window.ErrorEvent("error",{
                bubbles: !0,
                cancelable: !0,
                message: typeof e == "object" && e !== null && typeof e.message == "string" ? String(e.message) : String(e),
                error: e
            });
            if (!window.dispatchEvent(t))
                return
        } else if (typeof process == "object" && typeof process.emit == "function") {
            process.emit("uncaughtException", e);
            return
        }
        console.error(e)
    }
      , Nt = []
      , ya = 0
      , jr = 0;
    function Ni() {
        for (var e = ya, t = jr = ya = 0; t < e; ) {
            var n = Nt[t];
            Nt[t++] = null;
            var a = Nt[t];
            Nt[t++] = null;
            var s = Nt[t];
            Nt[t++] = null;
            var c = Nt[t];
            if (Nt[t++] = null,
            a !== null && s !== null) {
                var g = a.pending;
                g === null ? s.next = s : (s.next = g.next,
                g.next = s),
                a.pending = s
            }
            c !== 0 && nf(n, s, c)
        }
    }
    function Ei(e, t, n, a) {
        Nt[ya++] = e,
        Nt[ya++] = t,
        Nt[ya++] = n,
        Nt[ya++] = a,
        jr |= a,
        e.lanes |= a,
        e = e.alternate,
        e !== null && (e.lanes |= a)
    }
    function Nr(e, t, n, a) {
        return Ei(e, t, n, a),
        Ci(e)
    }
    function Kn(e, t) {
        return Ei(e, null, null, t),
        Ci(e)
    }
    function nf(e, t, n) {
        e.lanes |= n;
        var a = e.alternate;
        a !== null && (a.lanes |= n);
        for (var s = !1, c = e.return; c !== null; )
            c.childLanes |= n,
            a = c.alternate,
            a !== null && (a.childLanes |= n),
            c.tag === 22 && (e = c.stateNode,
            e === null || e._visibility & 1 || (s = !0)),
            e = c,
            c = c.return;
        return e.tag === 3 ? (c = e.stateNode,
        s && t !== null && (s = 31 - mt(n),
        e = c.hiddenUpdates,
        a = e[s],
        a === null ? e[s] = [t] : a.push(t),
        t.lane = n | 536870912),
        c) : null
    }
    function Ci(e) {
        if (50 < Dl)
            throw Dl = 0,
            Do = null,
            Error(u(185));
        for (var t = e.return; t !== null; )
            e = t,
            t = e.return;
        return e.tag === 3 ? e.stateNode : null
    }
    var va = {};
    function C0(e, t, n, a) {
        this.tag = e,
        this.key = n,
        this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null,
        this.index = 0,
        this.refCleanup = this.ref = null,
        this.pendingProps = t,
        this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null,
        this.mode = a,
        this.subtreeFlags = this.flags = 0,
        this.deletions = null,
        this.childLanes = this.lanes = 0,
        this.alternate = null
    }
    function pt(e, t, n, a) {
        return new C0(e,t,n,a)
    }
    function Er(e) {
        return e = e.prototype,
        !(!e || !e.isReactComponent)
    }
    function Pt(e, t) {
        var n = e.alternate;
        return n === null ? (n = pt(e.tag, t, e.key, e.mode),
        n.elementType = e.elementType,
        n.type = e.type,
        n.stateNode = e.stateNode,
        n.alternate = e,
        e.alternate = n) : (n.pendingProps = t,
        n.type = e.type,
        n.flags = 0,
        n.subtreeFlags = 0,
        n.deletions = null),
        n.flags = e.flags & 65011712,
        n.childLanes = e.childLanes,
        n.lanes = e.lanes,
        n.child = e.child,
        n.memoizedProps = e.memoizedProps,
        n.memoizedState = e.memoizedState,
        n.updateQueue = e.updateQueue,
        t = e.dependencies,
        n.dependencies = t === null ? null : {
            lanes: t.lanes,
            firstContext: t.firstContext
        },
        n.sibling = e.sibling,
        n.index = e.index,
        n.ref = e.ref,
        n.refCleanup = e.refCleanup,
        n
    }
    function af(e, t) {
        e.flags &= 65011714;
        var n = e.alternate;
        return n === null ? (e.childLanes = 0,
        e.lanes = t,
        e.child = null,
        e.subtreeFlags = 0,
        e.memoizedProps = null,
        e.memoizedState = null,
        e.updateQueue = null,
        e.dependencies = null,
        e.stateNode = null) : (e.childLanes = n.childLanes,
        e.lanes = n.lanes,
        e.child = n.child,
        e.subtreeFlags = 0,
        e.deletions = null,
        e.memoizedProps = n.memoizedProps,
        e.memoizedState = n.memoizedState,
        e.updateQueue = n.updateQueue,
        e.type = n.type,
        t = n.dependencies,
        e.dependencies = t === null ? null : {
            lanes: t.lanes,
            firstContext: t.firstContext
        }),
        e
    }
    function _i(e, t, n, a, s, c) {
        var g = 0;
        if (a = e,
        typeof e == "function")
            Er(e) && (g = 1);
        else if (typeof e == "string")
            g = Rx(e, n, J.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
        else
            e: switch (e) {
            case Ce:
                return e = pt(31, n, t, s),
                e.elementType = Ce,
                e.lanes = c,
                e;
            case T:
                return Fn(n.children, s, c, t);
            case N:
                g = 8,
                s |= 24;
                break;
            case M:
                return e = pt(12, n, t, s | 2),
                e.elementType = M,
                e.lanes = c,
                e;
            case W:
                return e = pt(13, n, t, s),
                e.elementType = W,
                e.lanes = c,
                e;
            case oe:
                return e = pt(19, n, t, s),
                e.elementType = oe,
                e.lanes = c,
                e;
            default:
                if (typeof e == "object" && e !== null)
                    switch (e.$$typeof) {
                    case Y:
                        g = 10;
                        break e;
                    case k:
                        g = 9;
                        break e;
                    case F:
                        g = 11;
                        break e;
                    case I:
                        g = 14;
                        break e;
                    case ye:
                        g = 16,
                        a = null;
                        break e
                    }
                g = 29,
                n = Error(u(130, e === null ? "null" : typeof e, "")),
                a = null
            }
        return t = pt(g, n, t, s),
        t.elementType = e,
        t.type = a,
        t.lanes = c,
        t
    }
    function Fn(e, t, n, a) {
        return e = pt(7, e, a, t),
        e.lanes = n,
        e
    }
    function Cr(e, t, n) {
        return e = pt(6, e, null, t),
        e.lanes = n,
        e
    }
    function lf(e) {
        var t = pt(18, null, null, 0);
        return t.stateNode = e,
        t
    }
    function _r(e, t, n) {
        return t = pt(4, e.children !== null ? e.children : [], e.key, t),
        t.lanes = n,
        t.stateNode = {
            containerInfo: e.containerInfo,
            pendingChildren: null,
            implementation: e.implementation
        },
        t
    }
    var sf = new WeakMap;
    function Et(e, t) {
        if (typeof e == "object" && e !== null) {
            var n = sf.get(e);
            return n !== void 0 ? n : (t = {
                value: e,
                source: t,
                stack: lc(t)
            },
            sf.set(e, t),
            t)
        }
        return {
            value: e,
            source: t,
            stack: lc(t)
        }
    }
    var ba = []
      , wa = 0
      , Ti = null
      , hl = 0
      , Ct = []
      , _t = 0
      , vn = null
      , Ht = 1
      , Bt = "";
    function en(e, t) {
        ba[wa++] = hl,
        ba[wa++] = Ti,
        Ti = e,
        hl = t
    }
    function rf(e, t, n) {
        Ct[_t++] = Ht,
        Ct[_t++] = Bt,
        Ct[_t++] = vn,
        vn = e;
        var a = Ht;
        e = Bt;
        var s = 32 - mt(a) - 1;
        a &= ~(1 << s),
        n += 1;
        var c = 32 - mt(t) + s;
        if (30 < c) {
            var g = s - s % 5;
            c = (a & (1 << g) - 1).toString(32),
            a >>= g,
            s -= g,
            Ht = 1 << 32 - mt(t) + s | n << s | a,
            Bt = c + e
        } else
            Ht = 1 << c | n << s | a,
            Bt = e
    }
    function Tr(e) {
        e.return !== null && (en(e, 1),
        rf(e, 1, 0))
    }
    function Ar(e) {
        for (; e === Ti; )
            Ti = ba[--wa],
            ba[wa] = null,
            hl = ba[--wa],
            ba[wa] = null;
        for (; e === vn; )
            vn = Ct[--_t],
            Ct[_t] = null,
            Bt = Ct[--_t],
            Ct[_t] = null,
            Ht = Ct[--_t],
            Ct[_t] = null
    }
    function of(e, t) {
        Ct[_t++] = Ht,
        Ct[_t++] = Bt,
        Ct[_t++] = vn,
        Ht = t.id,
        Bt = t.overflow,
        vn = e
    }
    var We = null
      , Me = null
      , ve = !1
      , bn = null
      , Tt = !1
      , Or = Error(u(519));
    function wn(e) {
        var t = Error(u(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", ""));
        throw ml(Et(t, e)),
        Or
    }
    function uf(e) {
        var t = e.stateNode
          , n = e.type
          , a = e.memoizedProps;
        switch (t[$e] = e,
        t[it] = a,
        n) {
        case "dialog":
            me("cancel", t),
            me("close", t);
            break;
        case "iframe":
        case "object":
        case "embed":
            me("load", t);
            break;
        case "video":
        case "audio":
            for (n = 0; n < Ul.length; n++)
                me(Ul[n], t);
            break;
        case "source":
            me("error", t);
            break;
        case "img":
        case "image":
        case "link":
            me("error", t),
            me("load", t);
            break;
        case "details":
            me("toggle", t);
            break;
        case "input":
            me("invalid", t),
            wc(t, a.value, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name, !0);
            break;
        case "select":
            me("invalid", t);
            break;
        case "textarea":
            me("invalid", t),
            jc(t, a.value, a.defaultValue, a.children)
        }
        n = a.children,
        typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || a.suppressHydrationWarning === !0 || Ch(t.textContent, n) ? (a.popover != null && (me("beforetoggle", t),
        me("toggle", t)),
        a.onScroll != null && me("scroll", t),
        a.onScrollEnd != null && me("scrollend", t),
        a.onClick != null && (t.onclick = Wt),
        t = !0) : t = !1,
        t || wn(e, !0)
    }
    function cf(e) {
        for (We = e.return; We; )
            switch (We.tag) {
            case 5:
            case 31:
            case 13:
                Tt = !1;
                return;
            case 27:
            case 3:
                Tt = !0;
                return;
            default:
                We = We.return
            }
    }
    function Sa(e) {
        if (e !== We)
            return !1;
        if (!ve)
            return cf(e),
            ve = !0,
            !1;
        var t = e.tag, n;
        if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type,
        n = !(n !== "form" && n !== "button") || Jo(e.type, e.memoizedProps)),
        n = !n),
        n && Me && wn(e),
        cf(e),
        t === 13) {
            if (e = e.memoizedState,
            e = e !== null ? e.dehydrated : null,
            !e)
                throw Error(u(317));
            Me = zh(e)
        } else if (t === 31) {
            if (e = e.memoizedState,
            e = e !== null ? e.dehydrated : null,
            !e)
                throw Error(u(317));
            Me = zh(e)
        } else
            t === 27 ? (t = Me,
            zn(e.type) ? (e = eu,
            eu = null,
            Me = e) : Me = t) : Me = We ? Ot(e.stateNode.nextSibling) : null;
        return !0
    }
    function Jn() {
        Me = We = null,
        ve = !1
    }
    function Rr() {
        var e = bn;
        return e !== null && (ct === null ? ct = e : ct.push.apply(ct, e),
        bn = null),
        e
    }
    function ml(e) {
        bn === null ? bn = [e] : bn.push(e)
    }
    var Lr = C(null)
      , $n = null
      , tn = null;
    function Sn(e, t, n) {
        Z(Lr, t._currentValue),
        t._currentValue = n
    }
    function nn(e) {
        e._currentValue = Lr.current,
        H(Lr)
    }
    function Mr(e, t, n) {
        for (; e !== null; ) {
            var a = e.alternate;
            if ((e.childLanes & t) !== t ? (e.childLanes |= t,
            a !== null && (a.childLanes |= t)) : a !== null && (a.childLanes & t) !== t && (a.childLanes |= t),
            e === n)
                break;
            e = e.return
        }
    }
    function Dr(e, t, n, a) {
        var s = e.child;
        for (s !== null && (s.return = e); s !== null; ) {
            var c = s.dependencies;
            if (c !== null) {
                var g = s.child;
                c = c.firstContext;
                e: for (; c !== null; ) {
                    var v = c;
                    c = s;
                    for (var E = 0; E < t.length; E++)
                        if (v.context === t[E]) {
                            c.lanes |= n,
                            v = c.alternate,
                            v !== null && (v.lanes |= n),
                            Mr(c.return, n, e),
                            a || (g = null);
                            break e
                        }
                    c = v.next
                }
            } else if (s.tag === 18) {
                if (g = s.return,
                g === null)
                    throw Error(u(341));
                g.lanes |= n,
                c = g.alternate,
                c !== null && (c.lanes |= n),
                Mr(g, n, e),
                g = null
            } else
                g = s.child;
            if (g !== null)
                g.return = s;
            else
                for (g = s; g !== null; ) {
                    if (g === e) {
                        g = null;
                        break
                    }
                    if (s = g.sibling,
                    s !== null) {
                        s.return = g.return,
                        g = s;
                        break
                    }
                    g = g.return
                }
            s = g
        }
    }
    function ja(e, t, n, a) {
        e = null;
        for (var s = t, c = !1; s !== null; ) {
            if (!c) {
                if ((s.flags & 524288) !== 0)
                    c = !0;
                else if ((s.flags & 262144) !== 0)
                    break
            }
            if (s.tag === 10) {
                var g = s.alternate;
                if (g === null)
                    throw Error(u(387));
                if (g = g.memoizedProps,
                g !== null) {
                    var v = s.type;
                    gt(s.pendingProps.value, g.value) || (e !== null ? e.push(v) : e = [v])
                }
            } else if (s === Ee.current) {
                if (g = s.alternate,
                g === null)
                    throw Error(u(387));
                g.memoizedState.memoizedState !== s.memoizedState.memoizedState && (e !== null ? e.push(Gl) : e = [Gl])
            }
            s = s.return
        }
        e !== null && Dr(t, e, n, a),
        t.flags |= 262144
    }
    function Ai(e) {
        for (e = e.firstContext; e !== null; ) {
            if (!gt(e.context._currentValue, e.memoizedValue))
                return !0;
            e = e.next
        }
        return !1
    }
    function Wn(e) {
        $n = e,
        tn = null,
        e = e.dependencies,
        e !== null && (e.firstContext = null)
    }
    function Ie(e) {
        return ff($n, e)
    }
    function Oi(e, t) {
        return $n === null && Wn(e),
        ff(e, t)
    }
    function ff(e, t) {
        var n = t._currentValue;
        if (t = {
            context: t,
            memoizedValue: n,
            next: null
        },
        tn === null) {
            if (e === null)
                throw Error(u(308));
            tn = t,
            e.dependencies = {
                lanes: 0,
                firstContext: t
            },
            e.flags |= 524288
        } else
            tn = tn.next = t;
        return n
    }
    var _0 = typeof AbortController < "u" ? AbortController : function() {
        var e = []
          , t = this.signal = {
            aborted: !1,
            addEventListener: function(n, a) {
                e.push(a)
            }
        };
        this.abort = function() {
            t.aborted = !0,
            e.forEach(function(n) {
                return n()
            })
        }
    }
      , T0 = i.unstable_scheduleCallback
      , A0 = i.unstable_NormalPriority
      , Ge = {
        $$typeof: Y,
        Consumer: null,
        Provider: null,
        _currentValue: null,
        _currentValue2: null,
        _threadCount: 0
    };
    function zr() {
        return {
            controller: new _0,
            data: new Map,
            refCount: 0
        }
    }
    function gl(e) {
        e.refCount--,
        e.refCount === 0 && T0(A0, function() {
            e.controller.abort()
        })
    }
    var pl = null
      , Ur = 0
      , Na = 0
      , Ea = null;
    function O0(e, t) {
        if (pl === null) {
            var n = pl = [];
            Ur = 0,
            Na = ko(),
            Ea = {
                status: "pending",
                value: void 0,
                then: function(a) {
                    n.push(a)
                }
            }
        }
        return Ur++,
        t.then(df, df),
        t
    }
    function df() {
        if (--Ur === 0 && pl !== null) {
            Ea !== null && (Ea.status = "fulfilled");
            var e = pl;
            pl = null,
            Na = 0,
            Ea = null;
            for (var t = 0; t < e.length; t++)
                (0,
                e[t])()
        }
    }
    function R0(e, t) {
        var n = []
          , a = {
            status: "pending",
            value: null,
            reason: null,
            then: function(s) {
                n.push(s)
            }
        };
        return e.then(function() {
            a.status = "fulfilled",
            a.value = t;
            for (var s = 0; s < n.length; s++)
                (0,
                n[s])(t)
        }, function(s) {
            for (a.status = "rejected",
            a.reason = s,
            s = 0; s < n.length; s++)
                (0,
                n[s])(void 0)
        }),
        a
    }
    var hf = z.S;
    z.S = function(e, t) {
        $d = dt(),
        typeof t == "object" && t !== null && typeof t.then == "function" && O0(e, t),
        hf !== null && hf(e, t)
    }
    ;
    var In = C(null);
    function qr() {
        var e = In.current;
        return e !== null ? e : Le.pooledCache
    }
    function Ri(e, t) {
        t === null ? Z(In, In.current) : Z(In, t.pool)
    }
    function mf() {
        var e = qr();
        return e === null ? null : {
            parent: Ge._currentValue,
            pool: e
        }
    }
    var Ca = Error(u(460))
      , Hr = Error(u(474))
      , Li = Error(u(542))
      , Mi = {
        then: function() {}
    };
    function gf(e) {
        return e = e.status,
        e === "fulfilled" || e === "rejected"
    }
    function pf(e, t, n) {
        switch (n = e[n],
        n === void 0 ? e.push(t) : n !== t && (t.then(Wt, Wt),
        t = n),
        t.status) {
        case "fulfilled":
            return t.value;
        case "rejected":
            throw e = t.reason,
            yf(e),
            e;
        default:
            if (typeof t.status == "string")
                t.then(Wt, Wt);
            else {
                if (e = Le,
                e !== null && 100 < e.shellSuspendCounter)
                    throw Error(u(482));
                e = t,
                e.status = "pending",
                e.then(function(a) {
                    if (t.status === "pending") {
                        var s = t;
                        s.status = "fulfilled",
                        s.value = a
                    }
                }, function(a) {
                    if (t.status === "pending") {
                        var s = t;
                        s.status = "rejected",
                        s.reason = a
                    }
                })
            }
            switch (t.status) {
            case "fulfilled":
                return t.value;
            case "rejected":
                throw e = t.reason,
                yf(e),
                e
            }
            throw ea = t,
            Ca
        }
    }
    function Pn(e) {
        try {
            var t = e._init;
            return t(e._payload)
        } catch (n) {
            throw n !== null && typeof n == "object" && typeof n.then == "function" ? (ea = n,
            Ca) : n
        }
    }
    var ea = null;
    function xf() {
        if (ea === null)
            throw Error(u(459));
        var e = ea;
        return ea = null,
        e
    }
    function yf(e) {
        if (e === Ca || e === Li)
            throw Error(u(483))
    }
    var _a = null
      , xl = 0;
    function Di(e) {
        var t = xl;
        return xl += 1,
        _a === null && (_a = []),
        pf(_a, e, t)
    }
    function yl(e, t) {
        t = t.props.ref,
        e.ref = t !== void 0 ? t : null
    }
    function zi(e, t) {
        throw t.$$typeof === S ? Error(u(525)) : (e = Object.prototype.toString.call(t),
        Error(u(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)))
    }
    function vf(e) {
        function t(A, _) {
            if (e) {
                var O = A.deletions;
                O === null ? (A.deletions = [_],
                A.flags |= 16) : O.push(_)
            }
        }
        function n(A, _) {
            if (!e)
                return null;
            for (; _ !== null; )
                t(A, _),
                _ = _.sibling;
            return null
        }
        function a(A) {
            for (var _ = new Map; A !== null; )
                A.key !== null ? _.set(A.key, A) : _.set(A.index, A),
                A = A.sibling;
            return _
        }
        function s(A, _) {
            return A = Pt(A, _),
            A.index = 0,
            A.sibling = null,
            A
        }
        function c(A, _, O) {
            return A.index = O,
            e ? (O = A.alternate,
            O !== null ? (O = O.index,
            O < _ ? (A.flags |= 67108866,
            _) : O) : (A.flags |= 67108866,
            _)) : (A.flags |= 1048576,
            _)
        }
        function g(A) {
            return e && A.alternate === null && (A.flags |= 67108866),
            A
        }
        function v(A, _, O, B) {
            return _ === null || _.tag !== 6 ? (_ = Cr(O, A.mode, B),
            _.return = A,
            _) : (_ = s(_, O),
            _.return = A,
            _)
        }
        function E(A, _, O, B) {
            var ee = O.type;
            return ee === T ? q(A, _, O.props.children, B, O.key) : _ !== null && (_.elementType === ee || typeof ee == "object" && ee !== null && ee.$$typeof === ye && Pn(ee) === _.type) ? (_ = s(_, O.props),
            yl(_, O),
            _.return = A,
            _) : (_ = _i(O.type, O.key, O.props, null, A.mode, B),
            yl(_, O),
            _.return = A,
            _)
        }
        function R(A, _, O, B) {
            return _ === null || _.tag !== 4 || _.stateNode.containerInfo !== O.containerInfo || _.stateNode.implementation !== O.implementation ? (_ = _r(O, A.mode, B),
            _.return = A,
            _) : (_ = s(_, O.children || []),
            _.return = A,
            _)
        }
        function q(A, _, O, B, ee) {
            return _ === null || _.tag !== 7 ? (_ = Fn(O, A.mode, B, ee),
            _.return = A,
            _) : (_ = s(_, O),
            _.return = A,
            _)
        }
        function G(A, _, O) {
            if (typeof _ == "string" && _ !== "" || typeof _ == "number" || typeof _ == "bigint")
                return _ = Cr("" + _, A.mode, O),
                _.return = A,
                _;
            if (typeof _ == "object" && _ !== null) {
                switch (_.$$typeof) {
                case w:
                    return O = _i(_.type, _.key, _.props, null, A.mode, O),
                    yl(O, _),
                    O.return = A,
                    O;
                case j:
                    return _ = _r(_, A.mode, O),
                    _.return = A,
                    _;
                case ye:
                    return _ = Pn(_),
                    G(A, _, O)
                }
                if (fe(_) || K(_))
                    return _ = Fn(_, A.mode, O, null),
                    _.return = A,
                    _;
                if (typeof _.then == "function")
                    return G(A, Di(_), O);
                if (_.$$typeof === Y)
                    return G(A, Oi(A, _), O);
                zi(A, _)
            }
            return null
        }
        function L(A, _, O, B) {
            var ee = _ !== null ? _.key : null;
            if (typeof O == "string" && O !== "" || typeof O == "number" || typeof O == "bigint")
                return ee !== null ? null : v(A, _, "" + O, B);
            if (typeof O == "object" && O !== null) {
                switch (O.$$typeof) {
                case w:
                    return O.key === ee ? E(A, _, O, B) : null;
                case j:
                    return O.key === ee ? R(A, _, O, B) : null;
                case ye:
                    return O = Pn(O),
                    L(A, _, O, B)
                }
                if (fe(O) || K(O))
                    return ee !== null ? null : q(A, _, O, B, null);
                if (typeof O.then == "function")
                    return L(A, _, Di(O), B);
                if (O.$$typeof === Y)
                    return L(A, _, Oi(A, O), B);
                zi(A, O)
            }
            return null
        }
        function D(A, _, O, B, ee) {
            if (typeof B == "string" && B !== "" || typeof B == "number" || typeof B == "bigint")
                return A = A.get(O) || null,
                v(_, A, "" + B, ee);
            if (typeof B == "object" && B !== null) {
                switch (B.$$typeof) {
                case w:
                    return A = A.get(B.key === null ? O : B.key) || null,
                    E(_, A, B, ee);
                case j:
                    return A = A.get(B.key === null ? O : B.key) || null,
                    R(_, A, B, ee);
                case ye:
                    return B = Pn(B),
                    D(A, _, O, B, ee)
                }
                if (fe(B) || K(B))
                    return A = A.get(O) || null,
                    q(_, A, B, ee, null);
                if (typeof B.then == "function")
                    return D(A, _, O, Di(B), ee);
                if (B.$$typeof === Y)
                    return D(A, _, O, Oi(_, B), ee);
                zi(_, B)
            }
            return null
        }
        function $(A, _, O, B) {
            for (var ee = null, we = null, P = _, ce = _ = 0, xe = null; P !== null && ce < O.length; ce++) {
                P.index > ce ? (xe = P,
                P = null) : xe = P.sibling;
                var Se = L(A, P, O[ce], B);
                if (Se === null) {
                    P === null && (P = xe);
                    break
                }
                e && P && Se.alternate === null && t(A, P),
                _ = c(Se, _, ce),
                we === null ? ee = Se : we.sibling = Se,
                we = Se,
                P = xe
            }
            if (ce === O.length)
                return n(A, P),
                ve && en(A, ce),
                ee;
            if (P === null) {
                for (; ce < O.length; ce++)
                    P = G(A, O[ce], B),
                    P !== null && (_ = c(P, _, ce),
                    we === null ? ee = P : we.sibling = P,
                    we = P);
                return ve && en(A, ce),
                ee
            }
            for (P = a(P); ce < O.length; ce++)
                xe = D(P, A, ce, O[ce], B),
                xe !== null && (e && xe.alternate !== null && P.delete(xe.key === null ? ce : xe.key),
                _ = c(xe, _, ce),
                we === null ? ee = xe : we.sibling = xe,
                we = xe);
            return e && P.forEach(function(kn) {
                return t(A, kn)
            }),
            ve && en(A, ce),
            ee
        }
        function ae(A, _, O, B) {
            if (O == null)
                throw Error(u(151));
            for (var ee = null, we = null, P = _, ce = _ = 0, xe = null, Se = O.next(); P !== null && !Se.done; ce++,
            Se = O.next()) {
                P.index > ce ? (xe = P,
                P = null) : xe = P.sibling;
                var kn = L(A, P, Se.value, B);
                if (kn === null) {
                    P === null && (P = xe);
                    break
                }
                e && P && kn.alternate === null && t(A, P),
                _ = c(kn, _, ce),
                we === null ? ee = kn : we.sibling = kn,
                we = kn,
                P = xe
            }
            if (Se.done)
                return n(A, P),
                ve && en(A, ce),
                ee;
            if (P === null) {
                for (; !Se.done; ce++,
                Se = O.next())
                    Se = G(A, Se.value, B),
                    Se !== null && (_ = c(Se, _, ce),
                    we === null ? ee = Se : we.sibling = Se,
                    we = Se);
                return ve && en(A, ce),
                ee
            }
            for (P = a(P); !Se.done; ce++,
            Se = O.next())
                Se = D(P, A, ce, Se.value, B),
                Se !== null && (e && Se.alternate !== null && P.delete(Se.key === null ? ce : Se.key),
                _ = c(Se, _, ce),
                we === null ? ee = Se : we.sibling = Se,
                we = Se);
            return e && P.forEach(function(Yx) {
                return t(A, Yx)
            }),
            ve && en(A, ce),
            ee
        }
        function Re(A, _, O, B) {
            if (typeof O == "object" && O !== null && O.type === T && O.key === null && (O = O.props.children),
            typeof O == "object" && O !== null) {
                switch (O.$$typeof) {
                case w:
                    e: {
                        for (var ee = O.key; _ !== null; ) {
                            if (_.key === ee) {
                                if (ee = O.type,
                                ee === T) {
                                    if (_.tag === 7) {
                                        n(A, _.sibling),
                                        B = s(_, O.props.children),
                                        B.return = A,
                                        A = B;
                                        break e
                                    }
                                } else if (_.elementType === ee || typeof ee == "object" && ee !== null && ee.$$typeof === ye && Pn(ee) === _.type) {
                                    n(A, _.sibling),
                                    B = s(_, O.props),
                                    yl(B, O),
                                    B.return = A,
                                    A = B;
                                    break e
                                }
                                n(A, _);
                                break
                            } else
                                t(A, _);
                            _ = _.sibling
                        }
                        O.type === T ? (B = Fn(O.props.children, A.mode, B, O.key),
                        B.return = A,
                        A = B) : (B = _i(O.type, O.key, O.props, null, A.mode, B),
                        yl(B, O),
                        B.return = A,
                        A = B)
                    }
                    return g(A);
                case j:
                    e: {
                        for (ee = O.key; _ !== null; ) {
                            if (_.key === ee)
                                if (_.tag === 4 && _.stateNode.containerInfo === O.containerInfo && _.stateNode.implementation === O.implementation) {
                                    n(A, _.sibling),
                                    B = s(_, O.children || []),
                                    B.return = A,
                                    A = B;
                                    break e
                                } else {
                                    n(A, _);
                                    break
                                }
                            else
                                t(A, _);
                            _ = _.sibling
                        }
                        B = _r(O, A.mode, B),
                        B.return = A,
                        A = B
                    }
                    return g(A);
                case ye:
                    return O = Pn(O),
                    Re(A, _, O, B)
                }
                if (fe(O))
                    return $(A, _, O, B);
                if (K(O)) {
                    if (ee = K(O),
                    typeof ee != "function")
                        throw Error(u(150));
                    return O = ee.call(O),
                    ae(A, _, O, B)
                }
                if (typeof O.then == "function")
                    return Re(A, _, Di(O), B);
                if (O.$$typeof === Y)
                    return Re(A, _, Oi(A, O), B);
                zi(A, O)
            }
            return typeof O == "string" && O !== "" || typeof O == "number" || typeof O == "bigint" ? (O = "" + O,
            _ !== null && _.tag === 6 ? (n(A, _.sibling),
            B = s(_, O),
            B.return = A,
            A = B) : (n(A, _),
            B = Cr(O, A.mode, B),
            B.return = A,
            A = B),
            g(A)) : n(A, _)
        }
        return function(A, _, O, B) {
            try {
                xl = 0;
                var ee = Re(A, _, O, B);
                return _a = null,
                ee
            } catch (P) {
                if (P === Ca || P === Li)
                    throw P;
                var we = pt(29, P, null, A.mode);
                return we.lanes = B,
                we.return = A,
                we
            }
        }
    }
    var ta = vf(!0)
      , bf = vf(!1)
      , jn = !1;
    function Br(e) {
        e.updateQueue = {
            baseState: e.memoizedState,
            firstBaseUpdate: null,
            lastBaseUpdate: null,
            shared: {
                pending: null,
                lanes: 0,
                hiddenCallbacks: null
            },
            callbacks: null
        }
    }
    function kr(e, t) {
        e = e.updateQueue,
        t.updateQueue === e && (t.updateQueue = {
            baseState: e.baseState,
            firstBaseUpdate: e.firstBaseUpdate,
            lastBaseUpdate: e.lastBaseUpdate,
            shared: e.shared,
            callbacks: null
        })
    }
    function Nn(e) {
        return {
            lane: e,
            tag: 0,
            payload: null,
            callback: null,
            next: null
        }
    }
    function En(e, t, n) {
        var a = e.updateQueue;
        if (a === null)
            return null;
        if (a = a.shared,
        (je & 2) !== 0) {
            var s = a.pending;
            return s === null ? t.next = t : (t.next = s.next,
            s.next = t),
            a.pending = t,
            t = Ci(e),
            nf(e, null, n),
            t
        }
        return Ei(e, a, t, n),
        Ci(e)
    }
    function vl(e, t, n) {
        if (t = t.updateQueue,
        t !== null && (t = t.shared,
        (n & 4194048) !== 0)) {
            var a = t.lanes;
            a &= e.pendingLanes,
            n |= a,
            t.lanes = n,
            cc(e, n)
        }
    }
    function Gr(e, t) {
        var n = e.updateQueue
          , a = e.alternate;
        if (a !== null && (a = a.updateQueue,
        n === a)) {
            var s = null
              , c = null;
            if (n = n.firstBaseUpdate,
            n !== null) {
                do {
                    var g = {
                        lane: n.lane,
                        tag: n.tag,
                        payload: n.payload,
                        callback: null,
                        next: null
                    };
                    c === null ? s = c = g : c = c.next = g,
                    n = n.next
                } while (n !== null);
                c === null ? s = c = t : c = c.next = t
            } else
                s = c = t;
            n = {
                baseState: a.baseState,
                firstBaseUpdate: s,
                lastBaseUpdate: c,
                shared: a.shared,
                callbacks: a.callbacks
            },
            e.updateQueue = n;
            return
        }
        e = n.lastBaseUpdate,
        e === null ? n.firstBaseUpdate = t : e.next = t,
        n.lastBaseUpdate = t
    }
    var Yr = !1;
    function bl() {
        if (Yr) {
            var e = Ea;
            if (e !== null)
                throw e
        }
    }
    function wl(e, t, n, a) {
        Yr = !1;
        var s = e.updateQueue;
        jn = !1;
        var c = s.firstBaseUpdate
          , g = s.lastBaseUpdate
          , v = s.shared.pending;
        if (v !== null) {
            s.shared.pending = null;
            var E = v
              , R = E.next;
            E.next = null,
            g === null ? c = R : g.next = R,
            g = E;
            var q = e.alternate;
            q !== null && (q = q.updateQueue,
            v = q.lastBaseUpdate,
            v !== g && (v === null ? q.firstBaseUpdate = R : v.next = R,
            q.lastBaseUpdate = E))
        }
        if (c !== null) {
            var G = s.baseState;
            g = 0,
            q = R = E = null,
            v = c;
            do {
                var L = v.lane & -536870913
                  , D = L !== v.lane;
                if (D ? (pe & L) === L : (a & L) === L) {
                    L !== 0 && L === Na && (Yr = !0),
                    q !== null && (q = q.next = {
                        lane: 0,
                        tag: v.tag,
                        payload: v.payload,
                        callback: null,
                        next: null
                    });
                    e: {
                        var $ = e
                          , ae = v;
                        L = t;
                        var Re = n;
                        switch (ae.tag) {
                        case 1:
                            if ($ = ae.payload,
                            typeof $ == "function") {
                                G = $.call(Re, G, L);
                                break e
                            }
                            G = $;
                            break e;
                        case 3:
                            $.flags = $.flags & -65537 | 128;
                        case 0:
                            if ($ = ae.payload,
                            L = typeof $ == "function" ? $.call(Re, G, L) : $,
                            L == null)
                                break e;
                            G = y({}, G, L);
                            break e;
                        case 2:
                            jn = !0
                        }
                    }
                    L = v.callback,
                    L !== null && (e.flags |= 64,
                    D && (e.flags |= 8192),
                    D = s.callbacks,
                    D === null ? s.callbacks = [L] : D.push(L))
                } else
                    D = {
                        lane: L,
                        tag: v.tag,
                        payload: v.payload,
                        callback: v.callback,
                        next: null
                    },
                    q === null ? (R = q = D,
                    E = G) : q = q.next = D,
                    g |= L;
                if (v = v.next,
                v === null) {
                    if (v = s.shared.pending,
                    v === null)
                        break;
                    D = v,
                    v = D.next,
                    D.next = null,
                    s.lastBaseUpdate = D,
                    s.shared.pending = null
                }
            } while (!0);
            q === null && (E = G),
            s.baseState = E,
            s.firstBaseUpdate = R,
            s.lastBaseUpdate = q,
            c === null && (s.shared.lanes = 0),
            On |= g,
            e.lanes = g,
            e.memoizedState = G
        }
    }
    function wf(e, t) {
        if (typeof e != "function")
            throw Error(u(191, e));
        e.call(t)
    }
    function Sf(e, t) {
        var n = e.callbacks;
        if (n !== null)
            for (e.callbacks = null,
            e = 0; e < n.length; e++)
                wf(n[e], t)
    }
    var Ta = C(null)
      , Ui = C(0);
    function jf(e, t) {
        e = dn,
        Z(Ui, e),
        Z(Ta, t),
        dn = e | t.baseLanes
    }
    function Vr() {
        Z(Ui, dn),
        Z(Ta, Ta.current)
    }
    function Qr() {
        dn = Ui.current,
        H(Ta),
        H(Ui)
    }
    var xt = C(null)
      , At = null;
    function Cn(e) {
        var t = e.alternate;
        Z(Be, Be.current & 1),
        Z(xt, e),
        At === null && (t === null || Ta.current !== null || t.memoizedState !== null) && (At = e)
    }
    function Xr(e) {
        Z(Be, Be.current),
        Z(xt, e),
        At === null && (At = e)
    }
    function Nf(e) {
        e.tag === 22 ? (Z(Be, Be.current),
        Z(xt, e),
        At === null && (At = e)) : _n()
    }
    function _n() {
        Z(Be, Be.current),
        Z(xt, xt.current)
    }
    function yt(e) {
        H(xt),
        At === e && (At = null),
        H(Be)
    }
    var Be = C(0);
    function qi(e) {
        for (var t = e; t !== null; ) {
            if (t.tag === 13) {
                var n = t.memoizedState;
                if (n !== null && (n = n.dehydrated,
                n === null || Io(n) || Po(n)))
                    return t
            } else if (t.tag === 19 && (t.memoizedProps.revealOrder === "forwards" || t.memoizedProps.revealOrder === "backwards" || t.memoizedProps.revealOrder === "unstable_legacy-backwards" || t.memoizedProps.revealOrder === "together")) {
                if ((t.flags & 128) !== 0)
                    return t
            } else if (t.child !== null) {
                t.child.return = t,
                t = t.child;
                continue
            }
            if (t === e)
                break;
            for (; t.sibling === null; ) {
                if (t.return === null || t.return === e)
                    return null;
                t = t.return
            }
            t.sibling.return = t.return,
            t = t.sibling
        }
        return null
    }
    var an = 0
      , re = null
      , Ae = null
      , Ye = null
      , Hi = !1
      , Aa = !1
      , na = !1
      , Bi = 0
      , Sl = 0
      , Oa = null
      , L0 = 0;
    function Ue() {
        throw Error(u(321))
    }
    function Zr(e, t) {
        if (t === null)
            return !1;
        for (var n = 0; n < t.length && n < e.length; n++)
            if (!gt(e[n], t[n]))
                return !1;
        return !0
    }
    function Kr(e, t, n, a, s, c) {
        return an = c,
        re = t,
        t.memoizedState = null,
        t.updateQueue = null,
        t.lanes = 0,
        z.H = e === null || e.memoizedState === null ? rd : oo,
        na = !1,
        c = n(a, s),
        na = !1,
        Aa && (c = Cf(t, n, a, s)),
        Ef(e),
        c
    }
    function Ef(e) {
        z.H = El;
        var t = Ae !== null && Ae.next !== null;
        if (an = 0,
        Ye = Ae = re = null,
        Hi = !1,
        Sl = 0,
        Oa = null,
        t)
            throw Error(u(300));
        e === null || Ve || (e = e.dependencies,
        e !== null && Ai(e) && (Ve = !0))
    }
    function Cf(e, t, n, a) {
        re = e;
        var s = 0;
        do {
            if (Aa && (Oa = null),
            Sl = 0,
            Aa = !1,
            25 <= s)
                throw Error(u(301));
            if (s += 1,
            Ye = Ae = null,
            e.updateQueue != null) {
                var c = e.updateQueue;
                c.lastEffect = null,
                c.events = null,
                c.stores = null,
                c.memoCache != null && (c.memoCache.index = 0)
            }
            z.H = od,
            c = t(n, a)
        } while (Aa);
        return c
    }
    function M0() {
        var e = z.H
          , t = e.useState()[0];
        return t = typeof t.then == "function" ? jl(t) : t,
        e = e.useState()[0],
        (Ae !== null ? Ae.memoizedState : null) !== e && (re.flags |= 1024),
        t
    }
    function Fr() {
        var e = Bi !== 0;
        return Bi = 0,
        e
    }
    function Jr(e, t, n) {
        t.updateQueue = e.updateQueue,
        t.flags &= -2053,
        e.lanes &= ~n
    }
    function $r(e) {
        if (Hi) {
            for (e = e.memoizedState; e !== null; ) {
                var t = e.queue;
                t !== null && (t.pending = null),
                e = e.next
            }
            Hi = !1
        }
        an = 0,
        Ye = Ae = re = null,
        Aa = !1,
        Sl = Bi = 0,
        Oa = null
    }
    function lt() {
        var e = {
            memoizedState: null,
            baseState: null,
            baseQueue: null,
            queue: null,
            next: null
        };
        return Ye === null ? re.memoizedState = Ye = e : Ye = Ye.next = e,
        Ye
    }
    function ke() {
        if (Ae === null) {
            var e = re.alternate;
            e = e !== null ? e.memoizedState : null
        } else
            e = Ae.next;
        var t = Ye === null ? re.memoizedState : Ye.next;
        if (t !== null)
            Ye = t,
            Ae = e;
        else {
            if (e === null)
                throw re.alternate === null ? Error(u(467)) : Error(u(310));
            Ae = e,
            e = {
                memoizedState: Ae.memoizedState,
                baseState: Ae.baseState,
                baseQueue: Ae.baseQueue,
                queue: Ae.queue,
                next: null
            },
            Ye === null ? re.memoizedState = Ye = e : Ye = Ye.next = e
        }
        return Ye
    }
    function ki() {
        return {
            lastEffect: null,
            events: null,
            stores: null,
            memoCache: null
        }
    }
    function jl(e) {
        var t = Sl;
        return Sl += 1,
        Oa === null && (Oa = []),
        e = pf(Oa, e, t),
        t = re,
        (Ye === null ? t.memoizedState : Ye.next) === null && (t = t.alternate,
        z.H = t === null || t.memoizedState === null ? rd : oo),
        e
    }
    function Gi(e) {
        if (e !== null && typeof e == "object") {
            if (typeof e.then == "function")
                return jl(e);
            if (e.$$typeof === Y)
                return Ie(e)
        }
        throw Error(u(438, String(e)))
    }
    function Wr(e) {
        var t = null
          , n = re.updateQueue;
        if (n !== null && (t = n.memoCache),
        t == null) {
            var a = re.alternate;
            a !== null && (a = a.updateQueue,
            a !== null && (a = a.memoCache,
            a != null && (t = {
                data: a.data.map(function(s) {
                    return s.slice()
                }),
                index: 0
            })))
        }
        if (t == null && (t = {
            data: [],
            index: 0
        }),
        n === null && (n = ki(),
        re.updateQueue = n),
        n.memoCache = t,
        n = t.data[t.index],
        n === void 0)
            for (n = t.data[t.index] = Array(e),
            a = 0; a < e; a++)
                n[a] = V;
        return t.index++,
        n
    }
    function ln(e, t) {
        return typeof t == "function" ? t(e) : t
    }
    function Yi(e) {
        var t = ke();
        return Ir(t, Ae, e)
    }
    function Ir(e, t, n) {
        var a = e.queue;
        if (a === null)
            throw Error(u(311));
        a.lastRenderedReducer = n;
        var s = e.baseQueue
          , c = a.pending;
        if (c !== null) {
            if (s !== null) {
                var g = s.next;
                s.next = c.next,
                c.next = g
            }
            t.baseQueue = s = c,
            a.pending = null
        }
        if (c = e.baseState,
        s === null)
            e.memoizedState = c;
        else {
            t = s.next;
            var v = g = null
              , E = null
              , R = t
              , q = !1;
            do {
                var G = R.lane & -536870913;
                if (G !== R.lane ? (pe & G) === G : (an & G) === G) {
                    var L = R.revertLane;
                    if (L === 0)
                        E !== null && (E = E.next = {
                            lane: 0,
                            revertLane: 0,
                            gesture: null,
                            action: R.action,
                            hasEagerState: R.hasEagerState,
                            eagerState: R.eagerState,
                            next: null
                        }),
                        G === Na && (q = !0);
                    else if ((an & L) === L) {
                        R = R.next,
                        L === Na && (q = !0);
                        continue
                    } else
                        G = {
                            lane: 0,
                            revertLane: R.revertLane,
                            gesture: null,
                            action: R.action,
                            hasEagerState: R.hasEagerState,
                            eagerState: R.eagerState,
                            next: null
                        },
                        E === null ? (v = E = G,
                        g = c) : E = E.next = G,
                        re.lanes |= L,
                        On |= L;
                    G = R.action,
                    na && n(c, G),
                    c = R.hasEagerState ? R.eagerState : n(c, G)
                } else
                    L = {
                        lane: G,
                        revertLane: R.revertLane,
                        gesture: R.gesture,
                        action: R.action,
                        hasEagerState: R.hasEagerState,
                        eagerState: R.eagerState,
                        next: null
                    },
                    E === null ? (v = E = L,
                    g = c) : E = E.next = L,
                    re.lanes |= G,
                    On |= G;
                R = R.next
            } while (R !== null && R !== t);
            if (E === null ? g = c : E.next = v,
            !gt(c, e.memoizedState) && (Ve = !0,
            q && (n = Ea,
            n !== null)))
                throw n;
            e.memoizedState = c,
            e.baseState = g,
            e.baseQueue = E,
            a.lastRenderedState = c
        }
        return s === null && (a.lanes = 0),
        [e.memoizedState, a.dispatch]
    }
    function Pr(e) {
        var t = ke()
          , n = t.queue;
        if (n === null)
            throw Error(u(311));
        n.lastRenderedReducer = e;
        var a = n.dispatch
          , s = n.pending
          , c = t.memoizedState;
        if (s !== null) {
            n.pending = null;
            var g = s = s.next;
            do
                c = e(c, g.action),
                g = g.next;
            while (g !== s);
            gt(c, t.memoizedState) || (Ve = !0),
            t.memoizedState = c,
            t.baseQueue === null && (t.baseState = c),
            n.lastRenderedState = c
        }
        return [c, a]
    }
    function _f(e, t, n) {
        var a = re
          , s = ke()
          , c = ve;
        if (c) {
            if (n === void 0)
                throw Error(u(407));
            n = n()
        } else
            n = t();
        var g = !gt((Ae || s).memoizedState, n);
        if (g && (s.memoizedState = n,
        Ve = !0),
        s = s.queue,
        no(Of.bind(null, a, s, e), [e]),
        s.getSnapshot !== t || g || Ye !== null && Ye.memoizedState.tag & 1) {
            if (a.flags |= 2048,
            Ra(9, {
                destroy: void 0
            }, Af.bind(null, a, s, n, t), null),
            Le === null)
                throw Error(u(349));
            c || (an & 127) !== 0 || Tf(a, t, n)
        }
        return n
    }
    function Tf(e, t, n) {
        e.flags |= 16384,
        e = {
            getSnapshot: t,
            value: n
        },
        t = re.updateQueue,
        t === null ? (t = ki(),
        re.updateQueue = t,
        t.stores = [e]) : (n = t.stores,
        n === null ? t.stores = [e] : n.push(e))
    }
    function Af(e, t, n, a) {
        t.value = n,
        t.getSnapshot = a,
        Rf(t) && Lf(e)
    }
    function Of(e, t, n) {
        return n(function() {
            Rf(t) && Lf(e)
        })
    }
    function Rf(e) {
        var t = e.getSnapshot;
        e = e.value;
        try {
            var n = t();
            return !gt(e, n)
        } catch {
            return !0
        }
    }
    function Lf(e) {
        var t = Kn(e, 2);
        t !== null && ft(t, e, 2)
    }
    function eo(e) {
        var t = lt();
        if (typeof e == "function") {
            var n = e;
            if (e = n(),
            na) {
                pn(!0);
                try {
                    n()
                } finally {
                    pn(!1)
                }
            }
        }
        return t.memoizedState = t.baseState = e,
        t.queue = {
            pending: null,
            lanes: 0,
            dispatch: null,
            lastRenderedReducer: ln,
            lastRenderedState: e
        },
        t
    }
    function Mf(e, t, n, a) {
        return e.baseState = n,
        Ir(e, Ae, typeof a == "function" ? a : ln)
    }
    function D0(e, t, n, a, s) {
        if (Xi(e))
            throw Error(u(485));
        if (e = t.action,
        e !== null) {
            var c = {
                payload: s,
                action: e,
                next: null,
                isTransition: !0,
                status: "pending",
                value: null,
                reason: null,
                listeners: [],
                then: function(g) {
                    c.listeners.push(g)
                }
            };
            z.T !== null ? n(!0) : c.isTransition = !1,
            a(c),
            n = t.pending,
            n === null ? (c.next = t.pending = c,
            Df(t, c)) : (c.next = n.next,
            t.pending = n.next = c)
        }
    }
    function Df(e, t) {
        var n = t.action
          , a = t.payload
          , s = e.state;
        if (t.isTransition) {
            var c = z.T
              , g = {};
            z.T = g;
            try {
                var v = n(s, a)
                  , E = z.S;
                E !== null && E(g, v),
                zf(e, t, v)
            } catch (R) {
                to(e, t, R)
            } finally {
                c !== null && g.types !== null && (c.types = g.types),
                z.T = c
            }
        } else
            try {
                c = n(s, a),
                zf(e, t, c)
            } catch (R) {
                to(e, t, R)
            }
    }
    function zf(e, t, n) {
        n !== null && typeof n == "object" && typeof n.then == "function" ? n.then(function(a) {
            Uf(e, t, a)
        }, function(a) {
            return to(e, t, a)
        }) : Uf(e, t, n)
    }
    function Uf(e, t, n) {
        t.status = "fulfilled",
        t.value = n,
        qf(t),
        e.state = n,
        t = e.pending,
        t !== null && (n = t.next,
        n === t ? e.pending = null : (n = n.next,
        t.next = n,
        Df(e, n)))
    }
    function to(e, t, n) {
        var a = e.pending;
        if (e.pending = null,
        a !== null) {
            a = a.next;
            do
                t.status = "rejected",
                t.reason = n,
                qf(t),
                t = t.next;
            while (t !== a)
        }
        e.action = null
    }
    function qf(e) {
        e = e.listeners;
        for (var t = 0; t < e.length; t++)
            (0,
            e[t])()
    }
    function Hf(e, t) {
        return t
    }
    function Bf(e, t) {
        if (ve) {
            var n = Le.formState;
            if (n !== null) {
                e: {
                    var a = re;
                    if (ve) {
                        if (Me) {
                            t: {
                                for (var s = Me, c = Tt; s.nodeType !== 8; ) {
                                    if (!c) {
                                        s = null;
                                        break t
                                    }
                                    if (s = Ot(s.nextSibling),
                                    s === null) {
                                        s = null;
                                        break t
                                    }
                                }
                                c = s.data,
                                s = c === "F!" || c === "F" ? s : null
                            }
                            if (s) {
                                Me = Ot(s.nextSibling),
                                a = s.data === "F!";
                                break e
                            }
                        }
                        wn(a)
                    }
                    a = !1
                }
                a && (t = n[0])
            }
        }
        return n = lt(),
        n.memoizedState = n.baseState = t,
        a = {
            pending: null,
            lanes: 0,
            dispatch: null,
            lastRenderedReducer: Hf,
            lastRenderedState: t
        },
        n.queue = a,
        n = ld.bind(null, re, a),
        a.dispatch = n,
        a = eo(!1),
        c = ro.bind(null, re, !1, a.queue),
        a = lt(),
        s = {
            state: t,
            dispatch: null,
            action: e,
            pending: null
        },
        a.queue = s,
        n = D0.bind(null, re, s, c, n),
        s.dispatch = n,
        a.memoizedState = e,
        [t, n, !1]
    }
    function kf(e) {
        var t = ke();
        return Gf(t, Ae, e)
    }
    function Gf(e, t, n) {
        if (t = Ir(e, t, Hf)[0],
        e = Yi(ln)[0],
        typeof t == "object" && t !== null && typeof t.then == "function")
            try {
                var a = jl(t)
            } catch (g) {
                throw g === Ca ? Li : g
            }
        else
            a = t;
        t = ke();
        var s = t.queue
          , c = s.dispatch;
        return n !== t.memoizedState && (re.flags |= 2048,
        Ra(9, {
            destroy: void 0
        }, z0.bind(null, s, n), null)),
        [a, c, e]
    }
    function z0(e, t) {
        e.action = t
    }
    function Yf(e) {
        var t = ke()
          , n = Ae;
        if (n !== null)
            return Gf(t, n, e);
        ke(),
        t = t.memoizedState,
        n = ke();
        var a = n.queue.dispatch;
        return n.memoizedState = e,
        [t, a, !1]
    }
    function Ra(e, t, n, a) {
        return e = {
            tag: e,
            create: n,
            deps: a,
            inst: t,
            next: null
        },
        t = re.updateQueue,
        t === null && (t = ki(),
        re.updateQueue = t),
        n = t.lastEffect,
        n === null ? t.lastEffect = e.next = e : (a = n.next,
        n.next = e,
        e.next = a,
        t.lastEffect = e),
        e
    }
    function Vf() {
        return ke().memoizedState
    }
    function Vi(e, t, n, a) {
        var s = lt();
        re.flags |= e,
        s.memoizedState = Ra(1 | t, {
            destroy: void 0
        }, n, a === void 0 ? null : a)
    }
    function Qi(e, t, n, a) {
        var s = ke();
        a = a === void 0 ? null : a;
        var c = s.memoizedState.inst;
        Ae !== null && a !== null && Zr(a, Ae.memoizedState.deps) ? s.memoizedState = Ra(t, c, n, a) : (re.flags |= e,
        s.memoizedState = Ra(1 | t, c, n, a))
    }
    function Qf(e, t) {
        Vi(8390656, 8, e, t)
    }
    function no(e, t) {
        Qi(2048, 8, e, t)
    }
    function U0(e) {
        re.flags |= 4;
        var t = re.updateQueue;
        if (t === null)
            t = ki(),
            re.updateQueue = t,
            t.events = [e];
        else {
            var n = t.events;
            n === null ? t.events = [e] : n.push(e)
        }
    }
    function Xf(e) {
        var t = ke().memoizedState;
        return U0({
            ref: t,
            nextImpl: e
        }),
        function() {
            if ((je & 2) !== 0)
                throw Error(u(440));
            return t.impl.apply(void 0, arguments)
        }
    }
    function Zf(e, t) {
        return Qi(4, 2, e, t)
    }
    function Kf(e, t) {
        return Qi(4, 4, e, t)
    }
    function Ff(e, t) {
        if (typeof t == "function") {
            e = e();
            var n = t(e);
            return function() {
                typeof n == "function" ? n() : t(null)
            }
        }
        if (t != null)
            return e = e(),
            t.current = e,
            function() {
                t.current = null
            }
    }
    function Jf(e, t, n) {
        n = n != null ? n.concat([e]) : null,
        Qi(4, 4, Ff.bind(null, t, e), n)
    }
    function ao() {}
    function $f(e, t) {
        var n = ke();
        t = t === void 0 ? null : t;
        var a = n.memoizedState;
        return t !== null && Zr(t, a[1]) ? a[0] : (n.memoizedState = [e, t],
        e)
    }
    function Wf(e, t) {
        var n = ke();
        t = t === void 0 ? null : t;
        var a = n.memoizedState;
        if (t !== null && Zr(t, a[1]))
            return a[0];
        if (a = e(),
        na) {
            pn(!0);
            try {
                e()
            } finally {
                pn(!1)
            }
        }
        return n.memoizedState = [a, t],
        a
    }
    function lo(e, t, n) {
        return n === void 0 || (an & 1073741824) !== 0 && (pe & 261930) === 0 ? e.memoizedState = t : (e.memoizedState = n,
        e = Id(),
        re.lanes |= e,
        On |= e,
        n)
    }
    function If(e, t, n, a) {
        return gt(n, t) ? n : Ta.current !== null ? (e = lo(e, n, a),
        gt(e, t) || (Ve = !0),
        e) : (an & 42) === 0 || (an & 1073741824) !== 0 && (pe & 261930) === 0 ? (Ve = !0,
        e.memoizedState = n) : (e = Id(),
        re.lanes |= e,
        On |= e,
        t)
    }
    function Pf(e, t, n, a, s) {
        var c = Q.p;
        Q.p = c !== 0 && 8 > c ? c : 8;
        var g = z.T
          , v = {};
        z.T = v,
        ro(e, !1, t, n);
        try {
            var E = s()
              , R = z.S;
            if (R !== null && R(v, E),
            E !== null && typeof E == "object" && typeof E.then == "function") {
                var q = R0(E, a);
                Nl(e, t, q, wt(e))
            } else
                Nl(e, t, a, wt(e))
        } catch (G) {
            Nl(e, t, {
                then: function() {},
                status: "rejected",
                reason: G
            }, wt())
        } finally {
            Q.p = c,
            g !== null && v.types !== null && (g.types = v.types),
            z.T = g
        }
    }
    function q0() {}
    function io(e, t, n, a) {
        if (e.tag !== 5)
            throw Error(u(476));
        var s = ed(e).queue;
        Pf(e, s, t, te, n === null ? q0 : function() {
            return td(e),
            n(a)
        }
        )
    }
    function ed(e) {
        var t = e.memoizedState;
        if (t !== null)
            return t;
        t = {
            memoizedState: te,
            baseState: te,
            baseQueue: null,
            queue: {
                pending: null,
                lanes: 0,
                dispatch: null,
                lastRenderedReducer: ln,
                lastRenderedState: te
            },
            next: null
        };
        var n = {};
        return t.next = {
            memoizedState: n,
            baseState: n,
            baseQueue: null,
            queue: {
                pending: null,
                lanes: 0,
                dispatch: null,
                lastRenderedReducer: ln,
                lastRenderedState: n
            },
            next: null
        },
        e.memoizedState = t,
        e = e.alternate,
        e !== null && (e.memoizedState = t),
        t
    }
    function td(e) {
        var t = ed(e);
        t.next === null && (t = e.alternate.memoizedState),
        Nl(e, t.next.queue, {}, wt())
    }
    function so() {
        return Ie(Gl)
    }
    function nd() {
        return ke().memoizedState
    }
    function ad() {
        return ke().memoizedState
    }
    function H0(e) {
        for (var t = e.return; t !== null; ) {
            switch (t.tag) {
            case 24:
            case 3:
                var n = wt();
                e = Nn(n);
                var a = En(t, e, n);
                a !== null && (ft(a, t, n),
                vl(a, t, n)),
                t = {
                    cache: zr()
                },
                e.payload = t;
                return
            }
            t = t.return
        }
    }
    function B0(e, t, n) {
        var a = wt();
        n = {
            lane: a,
            revertLane: 0,
            gesture: null,
            action: n,
            hasEagerState: !1,
            eagerState: null,
            next: null
        },
        Xi(e) ? id(t, n) : (n = Nr(e, t, n, a),
        n !== null && (ft(n, e, a),
        sd(n, t, a)))
    }
    function ld(e, t, n) {
        var a = wt();
        Nl(e, t, n, a)
    }
    function Nl(e, t, n, a) {
        var s = {
            lane: a,
            revertLane: 0,
            gesture: null,
            action: n,
            hasEagerState: !1,
            eagerState: null,
            next: null
        };
        if (Xi(e))
            id(t, s);
        else {
            var c = e.alternate;
            if (e.lanes === 0 && (c === null || c.lanes === 0) && (c = t.lastRenderedReducer,
            c !== null))
                try {
                    var g = t.lastRenderedState
                      , v = c(g, n);
                    if (s.hasEagerState = !0,
                    s.eagerState = v,
                    gt(v, g))
                        return Ei(e, t, s, 0),
                        Le === null && Ni(),
                        !1
                } catch {}
            if (n = Nr(e, t, s, a),
            n !== null)
                return ft(n, e, a),
                sd(n, t, a),
                !0
        }
        return !1
    }
    function ro(e, t, n, a) {
        if (a = {
            lane: 2,
            revertLane: ko(),
            gesture: null,
            action: a,
            hasEagerState: !1,
            eagerState: null,
            next: null
        },
        Xi(e)) {
            if (t)
                throw Error(u(479))
        } else
            t = Nr(e, n, a, 2),
            t !== null && ft(t, e, 2)
    }
    function Xi(e) {
        var t = e.alternate;
        return e === re || t !== null && t === re
    }
    function id(e, t) {
        Aa = Hi = !0;
        var n = e.pending;
        n === null ? t.next = t : (t.next = n.next,
        n.next = t),
        e.pending = t
    }
    function sd(e, t, n) {
        if ((n & 4194048) !== 0) {
            var a = t.lanes;
            a &= e.pendingLanes,
            n |= a,
            t.lanes = n,
            cc(e, n)
        }
    }
    var El = {
        readContext: Ie,
        use: Gi,
        useCallback: Ue,
        useContext: Ue,
        useEffect: Ue,
        useImperativeHandle: Ue,
        useLayoutEffect: Ue,
        useInsertionEffect: Ue,
        useMemo: Ue,
        useReducer: Ue,
        useRef: Ue,
        useState: Ue,
        useDebugValue: Ue,
        useDeferredValue: Ue,
        useTransition: Ue,
        useSyncExternalStore: Ue,
        useId: Ue,
        useHostTransitionStatus: Ue,
        useFormState: Ue,
        useActionState: Ue,
        useOptimistic: Ue,
        useMemoCache: Ue,
        useCacheRefresh: Ue
    };
    El.useEffectEvent = Ue;
    var rd = {
        readContext: Ie,
        use: Gi,
        useCallback: function(e, t) {
            return lt().memoizedState = [e, t === void 0 ? null : t],
            e
        },
        useContext: Ie,
        useEffect: Qf,
        useImperativeHandle: function(e, t, n) {
            n = n != null ? n.concat([e]) : null,
            Vi(4194308, 4, Ff.bind(null, t, e), n)
        },
        useLayoutEffect: function(e, t) {
            return Vi(4194308, 4, e, t)
        },
        useInsertionEffect: function(e, t) {
            Vi(4, 2, e, t)
        },
        useMemo: function(e, t) {
            var n = lt();
            t = t === void 0 ? null : t;
            var a = e();
            if (na) {
                pn(!0);
                try {
                    e()
                } finally {
                    pn(!1)
                }
            }
            return n.memoizedState = [a, t],
            a
        },
        useReducer: function(e, t, n) {
            var a = lt();
            if (n !== void 0) {
                var s = n(t);
                if (na) {
                    pn(!0);
                    try {
                        n(t)
                    } finally {
                        pn(!1)
                    }
                }
            } else
                s = t;
            return a.memoizedState = a.baseState = s,
            e = {
                pending: null,
                lanes: 0,
                dispatch: null,
                lastRenderedReducer: e,
                lastRenderedState: s
            },
            a.queue = e,
            e = e.dispatch = B0.bind(null, re, e),
            [a.memoizedState, e]
        },
        useRef: function(e) {
            var t = lt();
            return e = {
                current: e
            },
            t.memoizedState = e
        },
        useState: function(e) {
            e = eo(e);
            var t = e.queue
              , n = ld.bind(null, re, t);
            return t.dispatch = n,
            [e.memoizedState, n]
        },
        useDebugValue: ao,
        useDeferredValue: function(e, t) {
            var n = lt();
            return lo(n, e, t)
        },
        useTransition: function() {
            var e = eo(!1);
            return e = Pf.bind(null, re, e.queue, !0, !1),
            lt().memoizedState = e,
            [!1, e]
        },
        useSyncExternalStore: function(e, t, n) {
            var a = re
              , s = lt();
            if (ve) {
                if (n === void 0)
                    throw Error(u(407));
                n = n()
            } else {
                if (n = t(),
                Le === null)
                    throw Error(u(349));
                (pe & 127) !== 0 || Tf(a, t, n)
            }
            s.memoizedState = n;
            var c = {
                value: n,
                getSnapshot: t
            };
            return s.queue = c,
            Qf(Of.bind(null, a, c, e), [e]),
            a.flags |= 2048,
            Ra(9, {
                destroy: void 0
            }, Af.bind(null, a, c, n, t), null),
            n
        },
        useId: function() {
            var e = lt()
              , t = Le.identifierPrefix;
            if (ve) {
                var n = Bt
                  , a = Ht;
                n = (a & ~(1 << 32 - mt(a) - 1)).toString(32) + n,
                t = "_" + t + "R_" + n,
                n = Bi++,
                0 < n && (t += "H" + n.toString(32)),
                t += "_"
            } else
                n = L0++,
                t = "_" + t + "r_" + n.toString(32) + "_";
            return e.memoizedState = t
        },
        useHostTransitionStatus: so,
        useFormState: Bf,
        useActionState: Bf,
        useOptimistic: function(e) {
            var t = lt();
            t.memoizedState = t.baseState = e;
            var n = {
                pending: null,
                lanes: 0,
                dispatch: null,
                lastRenderedReducer: null,
                lastRenderedState: null
            };
            return t.queue = n,
            t = ro.bind(null, re, !0, n),
            n.dispatch = t,
            [e, t]
        },
        useMemoCache: Wr,
        useCacheRefresh: function() {
            return lt().memoizedState = H0.bind(null, re)
        },
        useEffectEvent: function(e) {
            var t = lt()
              , n = {
                impl: e
            };
            return t.memoizedState = n,
            function() {
                if ((je & 2) !== 0)
                    throw Error(u(440));
                return n.impl.apply(void 0, arguments)
            }
        }
    }
      , oo = {
        readContext: Ie,
        use: Gi,
        useCallback: $f,
        useContext: Ie,
        useEffect: no,
        useImperativeHandle: Jf,
        useInsertionEffect: Zf,
        useLayoutEffect: Kf,
        useMemo: Wf,
        useReducer: Yi,
        useRef: Vf,
        useState: function() {
            return Yi(ln)
        },
        useDebugValue: ao,
        useDeferredValue: function(e, t) {
            var n = ke();
            return If(n, Ae.memoizedState, e, t)
        },
        useTransition: function() {
            var e = Yi(ln)[0]
              , t = ke().memoizedState;
            return [typeof e == "boolean" ? e : jl(e), t]
        },
        useSyncExternalStore: _f,
        useId: nd,
        useHostTransitionStatus: so,
        useFormState: kf,
        useActionState: kf,
        useOptimistic: function(e, t) {
            var n = ke();
            return Mf(n, Ae, e, t)
        },
        useMemoCache: Wr,
        useCacheRefresh: ad
    };
    oo.useEffectEvent = Xf;
    var od = {
        readContext: Ie,
        use: Gi,
        useCallback: $f,
        useContext: Ie,
        useEffect: no,
        useImperativeHandle: Jf,
        useInsertionEffect: Zf,
        useLayoutEffect: Kf,
        useMemo: Wf,
        useReducer: Pr,
        useRef: Vf,
        useState: function() {
            return Pr(ln)
        },
        useDebugValue: ao,
        useDeferredValue: function(e, t) {
            var n = ke();
            return Ae === null ? lo(n, e, t) : If(n, Ae.memoizedState, e, t)
        },
        useTransition: function() {
            var e = Pr(ln)[0]
              , t = ke().memoizedState;
            return [typeof e == "boolean" ? e : jl(e), t]
        },
        useSyncExternalStore: _f,
        useId: nd,
        useHostTransitionStatus: so,
        useFormState: Yf,
        useActionState: Yf,
        useOptimistic: function(e, t) {
            var n = ke();
            return Ae !== null ? Mf(n, Ae, e, t) : (n.baseState = e,
            [e, n.queue.dispatch])
        },
        useMemoCache: Wr,
        useCacheRefresh: ad
    };
    od.useEffectEvent = Xf;
    function uo(e, t, n, a) {
        t = e.memoizedState,
        n = n(a, t),
        n = n == null ? t : y({}, t, n),
        e.memoizedState = n,
        e.lanes === 0 && (e.updateQueue.baseState = n)
    }
    var co = {
        enqueueSetState: function(e, t, n) {
            e = e._reactInternals;
            var a = wt()
              , s = Nn(a);
            s.payload = t,
            n != null && (s.callback = n),
            t = En(e, s, a),
            t !== null && (ft(t, e, a),
            vl(t, e, a))
        },
        enqueueReplaceState: function(e, t, n) {
            e = e._reactInternals;
            var a = wt()
              , s = Nn(a);
            s.tag = 1,
            s.payload = t,
            n != null && (s.callback = n),
            t = En(e, s, a),
            t !== null && (ft(t, e, a),
            vl(t, e, a))
        },
        enqueueForceUpdate: function(e, t) {
            e = e._reactInternals;
            var n = wt()
              , a = Nn(n);
            a.tag = 2,
            t != null && (a.callback = t),
            t = En(e, a, n),
            t !== null && (ft(t, e, n),
            vl(t, e, n))
        }
    };
    function ud(e, t, n, a, s, c, g) {
        return e = e.stateNode,
        typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(a, c, g) : t.prototype && t.prototype.isPureReactComponent ? !fl(n, a) || !fl(s, c) : !0
    }
    function cd(e, t, n, a) {
        e = t.state,
        typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, a),
        typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, a),
        t.state !== e && co.enqueueReplaceState(t, t.state, null)
    }
    function aa(e, t) {
        var n = t;
        if ("ref"in t) {
            n = {};
            for (var a in t)
                a !== "ref" && (n[a] = t[a])
        }
        if (e = e.defaultProps) {
            n === t && (n = y({}, n));
            for (var s in e)
                n[s] === void 0 && (n[s] = e[s])
        }
        return n
    }
    function fd(e) {
        ji(e)
    }
    function dd(e) {
        console.error(e)
    }
    function hd(e) {
        ji(e)
    }
    function Zi(e, t) {
        try {
            var n = e.onUncaughtError;
            n(t.value, {
                componentStack: t.stack
            })
        } catch (a) {
            setTimeout(function() {
                throw a
            })
        }
    }
    function md(e, t, n) {
        try {
            var a = e.onCaughtError;
            a(n.value, {
                componentStack: n.stack,
                errorBoundary: t.tag === 1 ? t.stateNode : null
            })
        } catch (s) {
            setTimeout(function() {
                throw s
            })
        }
    }
    function fo(e, t, n) {
        return n = Nn(n),
        n.tag = 3,
        n.payload = {
            element: null
        },
        n.callback = function() {
            Zi(e, t)
        }
        ,
        n
    }
    function gd(e) {
        return e = Nn(e),
        e.tag = 3,
        e
    }
    function pd(e, t, n, a) {
        var s = n.type.getDerivedStateFromError;
        if (typeof s == "function") {
            var c = a.value;
            e.payload = function() {
                return s(c)
            }
            ,
            e.callback = function() {
                md(t, n, a)
            }
        }
        var g = n.stateNode;
        g !== null && typeof g.componentDidCatch == "function" && (e.callback = function() {
            md(t, n, a),
            typeof s != "function" && (Rn === null ? Rn = new Set([this]) : Rn.add(this));
            var v = a.stack;
            this.componentDidCatch(a.value, {
                componentStack: v !== null ? v : ""
            })
        }
        )
    }
    function k0(e, t, n, a, s) {
        if (n.flags |= 32768,
        a !== null && typeof a == "object" && typeof a.then == "function") {
            if (t = n.alternate,
            t !== null && ja(t, n, s, !0),
            n = xt.current,
            n !== null) {
                switch (n.tag) {
                case 31:
                case 13:
                    return At === null ? ls() : n.alternate === null && qe === 0 && (qe = 3),
                    n.flags &= -257,
                    n.flags |= 65536,
                    n.lanes = s,
                    a === Mi ? n.flags |= 16384 : (t = n.updateQueue,
                    t === null ? n.updateQueue = new Set([a]) : t.add(a),
                    qo(e, a, s)),
                    !1;
                case 22:
                    return n.flags |= 65536,
                    a === Mi ? n.flags |= 16384 : (t = n.updateQueue,
                    t === null ? (t = {
                        transitions: null,
                        markerInstances: null,
                        retryQueue: new Set([a])
                    },
                    n.updateQueue = t) : (n = t.retryQueue,
                    n === null ? t.retryQueue = new Set([a]) : n.add(a)),
                    qo(e, a, s)),
                    !1
                }
                throw Error(u(435, n.tag))
            }
            return qo(e, a, s),
            ls(),
            !1
        }
        if (ve)
            return t = xt.current,
            t !== null ? ((t.flags & 65536) === 0 && (t.flags |= 256),
            t.flags |= 65536,
            t.lanes = s,
            a !== Or && (e = Error(u(422), {
                cause: a
            }),
            ml(Et(e, n)))) : (a !== Or && (t = Error(u(423), {
                cause: a
            }),
            ml(Et(t, n))),
            e = e.current.alternate,
            e.flags |= 65536,
            s &= -s,
            e.lanes |= s,
            a = Et(a, n),
            s = fo(e.stateNode, a, s),
            Gr(e, s),
            qe !== 4 && (qe = 2)),
            !1;
        var c = Error(u(520), {
            cause: a
        });
        if (c = Et(c, n),
        Ml === null ? Ml = [c] : Ml.push(c),
        qe !== 4 && (qe = 2),
        t === null)
            return !0;
        a = Et(a, n),
        n = t;
        do {
            switch (n.tag) {
            case 3:
                return n.flags |= 65536,
                e = s & -s,
                n.lanes |= e,
                e = fo(n.stateNode, a, e),
                Gr(n, e),
                !1;
            case 1:
                if (t = n.type,
                c = n.stateNode,
                (n.flags & 128) === 0 && (typeof t.getDerivedStateFromError == "function" || c !== null && typeof c.componentDidCatch == "function" && (Rn === null || !Rn.has(c))))
                    return n.flags |= 65536,
                    s &= -s,
                    n.lanes |= s,
                    s = gd(s),
                    pd(s, e, n, a),
                    Gr(n, s),
                    !1
            }
            n = n.return
        } while (n !== null);
        return !1
    }
    var ho = Error(u(461))
      , Ve = !1;
    function Pe(e, t, n, a) {
        t.child = e === null ? bf(t, null, n, a) : ta(t, e.child, n, a)
    }
    function xd(e, t, n, a, s) {
        n = n.render;
        var c = t.ref;
        if ("ref"in a) {
            var g = {};
            for (var v in a)
                v !== "ref" && (g[v] = a[v])
        } else
            g = a;
        return Wn(t),
        a = Kr(e, t, n, g, c, s),
        v = Fr(),
        e !== null && !Ve ? (Jr(e, t, s),
        sn(e, t, s)) : (ve && v && Tr(t),
        t.flags |= 1,
        Pe(e, t, a, s),
        t.child)
    }
    function yd(e, t, n, a, s) {
        if (e === null) {
            var c = n.type;
            return typeof c == "function" && !Er(c) && c.defaultProps === void 0 && n.compare === null ? (t.tag = 15,
            t.type = c,
            vd(e, t, c, a, s)) : (e = _i(n.type, null, a, t, t.mode, s),
            e.ref = t.ref,
            e.return = t,
            t.child = e)
        }
        if (c = e.child,
        !wo(e, s)) {
            var g = c.memoizedProps;
            if (n = n.compare,
            n = n !== null ? n : fl,
            n(g, a) && e.ref === t.ref)
                return sn(e, t, s)
        }
        return t.flags |= 1,
        e = Pt(c, a),
        e.ref = t.ref,
        e.return = t,
        t.child = e
    }
    function vd(e, t, n, a, s) {
        if (e !== null) {
            var c = e.memoizedProps;
            if (fl(c, a) && e.ref === t.ref)
                if (Ve = !1,
                t.pendingProps = a = c,
                wo(e, s))
                    (e.flags & 131072) !== 0 && (Ve = !0);
                else
                    return t.lanes = e.lanes,
                    sn(e, t, s)
        }
        return mo(e, t, n, a, s)
    }
    function bd(e, t, n, a) {
        var s = a.children
          , c = e !== null ? e.memoizedState : null;
        if (e === null && t.stateNode === null && (t.stateNode = {
            _visibility: 1,
            _pendingMarkers: null,
            _retryCache: null,
            _transitions: null
        }),
        a.mode === "hidden") {
            if ((t.flags & 128) !== 0) {
                if (c = c !== null ? c.baseLanes | n : n,
                e !== null) {
                    for (a = t.child = e.child,
                    s = 0; a !== null; )
                        s = s | a.lanes | a.childLanes,
                        a = a.sibling;
                    a = s & ~c
                } else
                    a = 0,
                    t.child = null;
                return wd(e, t, c, n, a)
            }
            if ((n & 536870912) !== 0)
                t.memoizedState = {
                    baseLanes: 0,
                    cachePool: null
                },
                e !== null && Ri(t, c !== null ? c.cachePool : null),
                c !== null ? jf(t, c) : Vr(),
                Nf(t);
            else
                return a = t.lanes = 536870912,
                wd(e, t, c !== null ? c.baseLanes | n : n, n, a)
        } else
            c !== null ? (Ri(t, c.cachePool),
            jf(t, c),
            _n(),
            t.memoizedState = null) : (e !== null && Ri(t, null),
            Vr(),
            _n());
        return Pe(e, t, s, n),
        t.child
    }
    function Cl(e, t) {
        return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
            _visibility: 1,
            _pendingMarkers: null,
            _retryCache: null,
            _transitions: null
        }),
        t.sibling
    }
    function wd(e, t, n, a, s) {
        var c = qr();
        return c = c === null ? null : {
            parent: Ge._currentValue,
            pool: c
        },
        t.memoizedState = {
            baseLanes: n,
            cachePool: c
        },
        e !== null && Ri(t, null),
        Vr(),
        Nf(t),
        e !== null && ja(e, t, a, !0),
        t.childLanes = s,
        null
    }
    function Ki(e, t) {
        return t = Ji({
            mode: t.mode,
            children: t.children
        }, e.mode),
        t.ref = e.ref,
        e.child = t,
        t.return = e,
        t
    }
    function Sd(e, t, n) {
        return ta(t, e.child, null, n),
        e = Ki(t, t.pendingProps),
        e.flags |= 2,
        yt(t),
        t.memoizedState = null,
        e
    }
    function G0(e, t, n) {
        var a = t.pendingProps
          , s = (t.flags & 128) !== 0;
        if (t.flags &= -129,
        e === null) {
            if (ve) {
                if (a.mode === "hidden")
                    return e = Ki(t, a),
                    t.lanes = 536870912,
                    Cl(null, e);
                if (Xr(t),
                (e = Me) ? (e = Dh(e, Tt),
                e = e !== null && e.data === "&" ? e : null,
                e !== null && (t.memoizedState = {
                    dehydrated: e,
                    treeContext: vn !== null ? {
                        id: Ht,
                        overflow: Bt
                    } : null,
                    retryLane: 536870912,
                    hydrationErrors: null
                },
                n = lf(e),
                n.return = t,
                t.child = n,
                We = t,
                Me = null)) : e = null,
                e === null)
                    throw wn(t);
                return t.lanes = 536870912,
                null
            }
            return Ki(t, a)
        }
        var c = e.memoizedState;
        if (c !== null) {
            var g = c.dehydrated;
            if (Xr(t),
            s)
                if (t.flags & 256)
                    t.flags &= -257,
                    t = Sd(e, t, n);
                else if (t.memoizedState !== null)
                    t.child = e.child,
                    t.flags |= 128,
                    t = null;
                else
                    throw Error(u(558));
            else if (Ve || ja(e, t, n, !1),
            s = (n & e.childLanes) !== 0,
            Ve || s) {
                if (a = Le,
                a !== null && (g = fc(a, n),
                g !== 0 && g !== c.retryLane))
                    throw c.retryLane = g,
                    Kn(e, g),
                    ft(a, e, g),
                    ho;
                ls(),
                t = Sd(e, t, n)
            } else
                e = c.treeContext,
                Me = Ot(g.nextSibling),
                We = t,
                ve = !0,
                bn = null,
                Tt = !1,
                e !== null && of(t, e),
                t = Ki(t, a),
                t.flags |= 4096;
            return t
        }
        return e = Pt(e.child, {
            mode: a.mode,
            children: a.children
        }),
        e.ref = t.ref,
        t.child = e,
        e.return = t,
        e
    }
    function Fi(e, t) {
        var n = t.ref;
        if (n === null)
            e !== null && e.ref !== null && (t.flags |= 4194816);
        else {
            if (typeof n != "function" && typeof n != "object")
                throw Error(u(284));
            (e === null || e.ref !== n) && (t.flags |= 4194816)
        }
    }
    function mo(e, t, n, a, s) {
        return Wn(t),
        n = Kr(e, t, n, a, void 0, s),
        a = Fr(),
        e !== null && !Ve ? (Jr(e, t, s),
        sn(e, t, s)) : (ve && a && Tr(t),
        t.flags |= 1,
        Pe(e, t, n, s),
        t.child)
    }
    function jd(e, t, n, a, s, c) {
        return Wn(t),
        t.updateQueue = null,
        n = Cf(t, a, n, s),
        Ef(e),
        a = Fr(),
        e !== null && !Ve ? (Jr(e, t, c),
        sn(e, t, c)) : (ve && a && Tr(t),
        t.flags |= 1,
        Pe(e, t, n, c),
        t.child)
    }
    function Nd(e, t, n, a, s) {
        if (Wn(t),
        t.stateNode === null) {
            var c = va
              , g = n.contextType;
            typeof g == "object" && g !== null && (c = Ie(g)),
            c = new n(a,c),
            t.memoizedState = c.state !== null && c.state !== void 0 ? c.state : null,
            c.updater = co,
            t.stateNode = c,
            c._reactInternals = t,
            c = t.stateNode,
            c.props = a,
            c.state = t.memoizedState,
            c.refs = {},
            Br(t),
            g = n.contextType,
            c.context = typeof g == "object" && g !== null ? Ie(g) : va,
            c.state = t.memoizedState,
            g = n.getDerivedStateFromProps,
            typeof g == "function" && (uo(t, n, g, a),
            c.state = t.memoizedState),
            typeof n.getDerivedStateFromProps == "function" || typeof c.getSnapshotBeforeUpdate == "function" || typeof c.UNSAFE_componentWillMount != "function" && typeof c.componentWillMount != "function" || (g = c.state,
            typeof c.componentWillMount == "function" && c.componentWillMount(),
            typeof c.UNSAFE_componentWillMount == "function" && c.UNSAFE_componentWillMount(),
            g !== c.state && co.enqueueReplaceState(c, c.state, null),
            wl(t, a, c, s),
            bl(),
            c.state = t.memoizedState),
            typeof c.componentDidMount == "function" && (t.flags |= 4194308),
            a = !0
        } else if (e === null) {
            c = t.stateNode;
            var v = t.memoizedProps
              , E = aa(n, v);
            c.props = E;
            var R = c.context
              , q = n.contextType;
            g = va,
            typeof q == "object" && q !== null && (g = Ie(q));
            var G = n.getDerivedStateFromProps;
            q = typeof G == "function" || typeof c.getSnapshotBeforeUpdate == "function",
            v = t.pendingProps !== v,
            q || typeof c.UNSAFE_componentWillReceiveProps != "function" && typeof c.componentWillReceiveProps != "function" || (v || R !== g) && cd(t, c, a, g),
            jn = !1;
            var L = t.memoizedState;
            c.state = L,
            wl(t, a, c, s),
            bl(),
            R = t.memoizedState,
            v || L !== R || jn ? (typeof G == "function" && (uo(t, n, G, a),
            R = t.memoizedState),
            (E = jn || ud(t, n, E, a, L, R, g)) ? (q || typeof c.UNSAFE_componentWillMount != "function" && typeof c.componentWillMount != "function" || (typeof c.componentWillMount == "function" && c.componentWillMount(),
            typeof c.UNSAFE_componentWillMount == "function" && c.UNSAFE_componentWillMount()),
            typeof c.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof c.componentDidMount == "function" && (t.flags |= 4194308),
            t.memoizedProps = a,
            t.memoizedState = R),
            c.props = a,
            c.state = R,
            c.context = g,
            a = E) : (typeof c.componentDidMount == "function" && (t.flags |= 4194308),
            a = !1)
        } else {
            c = t.stateNode,
            kr(e, t),
            g = t.memoizedProps,
            q = aa(n, g),
            c.props = q,
            G = t.pendingProps,
            L = c.context,
            R = n.contextType,
            E = va,
            typeof R == "object" && R !== null && (E = Ie(R)),
            v = n.getDerivedStateFromProps,
            (R = typeof v == "function" || typeof c.getSnapshotBeforeUpdate == "function") || typeof c.UNSAFE_componentWillReceiveProps != "function" && typeof c.componentWillReceiveProps != "function" || (g !== G || L !== E) && cd(t, c, a, E),
            jn = !1,
            L = t.memoizedState,
            c.state = L,
            wl(t, a, c, s),
            bl();
            var D = t.memoizedState;
            g !== G || L !== D || jn || e !== null && e.dependencies !== null && Ai(e.dependencies) ? (typeof v == "function" && (uo(t, n, v, a),
            D = t.memoizedState),
            (q = jn || ud(t, n, q, a, L, D, E) || e !== null && e.dependencies !== null && Ai(e.dependencies)) ? (R || typeof c.UNSAFE_componentWillUpdate != "function" && typeof c.componentWillUpdate != "function" || (typeof c.componentWillUpdate == "function" && c.componentWillUpdate(a, D, E),
            typeof c.UNSAFE_componentWillUpdate == "function" && c.UNSAFE_componentWillUpdate(a, D, E)),
            typeof c.componentDidUpdate == "function" && (t.flags |= 4),
            typeof c.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof c.componentDidUpdate != "function" || g === e.memoizedProps && L === e.memoizedState || (t.flags |= 4),
            typeof c.getSnapshotBeforeUpdate != "function" || g === e.memoizedProps && L === e.memoizedState || (t.flags |= 1024),
            t.memoizedProps = a,
            t.memoizedState = D),
            c.props = a,
            c.state = D,
            c.context = E,
            a = q) : (typeof c.componentDidUpdate != "function" || g === e.memoizedProps && L === e.memoizedState || (t.flags |= 4),
            typeof c.getSnapshotBeforeUpdate != "function" || g === e.memoizedProps && L === e.memoizedState || (t.flags |= 1024),
            a = !1)
        }
        return c = a,
        Fi(e, t),
        a = (t.flags & 128) !== 0,
        c || a ? (c = t.stateNode,
        n = a && typeof n.getDerivedStateFromError != "function" ? null : c.render(),
        t.flags |= 1,
        e !== null && a ? (t.child = ta(t, e.child, null, s),
        t.child = ta(t, null, n, s)) : Pe(e, t, n, s),
        t.memoizedState = c.state,
        e = t.child) : e = sn(e, t, s),
        e
    }
    function Ed(e, t, n, a) {
        return Jn(),
        t.flags |= 256,
        Pe(e, t, n, a),
        t.child
    }
    var go = {
        dehydrated: null,
        treeContext: null,
        retryLane: 0,
        hydrationErrors: null
    };
    function po(e) {
        return {
            baseLanes: e,
            cachePool: mf()
        }
    }
    function xo(e, t, n) {
        return e = e !== null ? e.childLanes & ~n : 0,
        t && (e |= bt),
        e
    }
    function Cd(e, t, n) {
        var a = t.pendingProps, s = !1, c = (t.flags & 128) !== 0, g;
        if ((g = c) || (g = e !== null && e.memoizedState === null ? !1 : (Be.current & 2) !== 0),
        g && (s = !0,
        t.flags &= -129),
        g = (t.flags & 32) !== 0,
        t.flags &= -33,
        e === null) {
            if (ve) {
                if (s ? Cn(t) : _n(),
                (e = Me) ? (e = Dh(e, Tt),
                e = e !== null && e.data !== "&" ? e : null,
                e !== null && (t.memoizedState = {
                    dehydrated: e,
                    treeContext: vn !== null ? {
                        id: Ht,
                        overflow: Bt
                    } : null,
                    retryLane: 536870912,
                    hydrationErrors: null
                },
                n = lf(e),
                n.return = t,
                t.child = n,
                We = t,
                Me = null)) : e = null,
                e === null)
                    throw wn(t);
                return Po(e) ? t.lanes = 32 : t.lanes = 536870912,
                null
            }
            var v = a.children;
            return a = a.fallback,
            s ? (_n(),
            s = t.mode,
            v = Ji({
                mode: "hidden",
                children: v
            }, s),
            a = Fn(a, s, n, null),
            v.return = t,
            a.return = t,
            v.sibling = a,
            t.child = v,
            a = t.child,
            a.memoizedState = po(n),
            a.childLanes = xo(e, g, n),
            t.memoizedState = go,
            Cl(null, a)) : (Cn(t),
            yo(t, v))
        }
        var E = e.memoizedState;
        if (E !== null && (v = E.dehydrated,
        v !== null)) {
            if (c)
                t.flags & 256 ? (Cn(t),
                t.flags &= -257,
                t = vo(e, t, n)) : t.memoizedState !== null ? (_n(),
                t.child = e.child,
                t.flags |= 128,
                t = null) : (_n(),
                v = a.fallback,
                s = t.mode,
                a = Ji({
                    mode: "visible",
                    children: a.children
                }, s),
                v = Fn(v, s, n, null),
                v.flags |= 2,
                a.return = t,
                v.return = t,
                a.sibling = v,
                t.child = a,
                ta(t, e.child, null, n),
                a = t.child,
                a.memoizedState = po(n),
                a.childLanes = xo(e, g, n),
                t.memoizedState = go,
                t = Cl(null, a));
            else if (Cn(t),
            Po(v)) {
                if (g = v.nextSibling && v.nextSibling.dataset,
                g)
                    var R = g.dgst;
                g = R,
                a = Error(u(419)),
                a.stack = "",
                a.digest = g,
                ml({
                    value: a,
                    source: null,
                    stack: null
                }),
                t = vo(e, t, n)
            } else if (Ve || ja(e, t, n, !1),
            g = (n & e.childLanes) !== 0,
            Ve || g) {
                if (g = Le,
                g !== null && (a = fc(g, n),
                a !== 0 && a !== E.retryLane))
                    throw E.retryLane = a,
                    Kn(e, a),
                    ft(g, e, a),
                    ho;
                Io(v) || ls(),
                t = vo(e, t, n)
            } else
                Io(v) ? (t.flags |= 192,
                t.child = e.child,
                t = null) : (e = E.treeContext,
                Me = Ot(v.nextSibling),
                We = t,
                ve = !0,
                bn = null,
                Tt = !1,
                e !== null && of(t, e),
                t = yo(t, a.children),
                t.flags |= 4096);
            return t
        }
        return s ? (_n(),
        v = a.fallback,
        s = t.mode,
        E = e.child,
        R = E.sibling,
        a = Pt(E, {
            mode: "hidden",
            children: a.children
        }),
        a.subtreeFlags = E.subtreeFlags & 65011712,
        R !== null ? v = Pt(R, v) : (v = Fn(v, s, n, null),
        v.flags |= 2),
        v.return = t,
        a.return = t,
        a.sibling = v,
        t.child = a,
        Cl(null, a),
        a = t.child,
        v = e.child.memoizedState,
        v === null ? v = po(n) : (s = v.cachePool,
        s !== null ? (E = Ge._currentValue,
        s = s.parent !== E ? {
            parent: E,
            pool: E
        } : s) : s = mf(),
        v = {
            baseLanes: v.baseLanes | n,
            cachePool: s
        }),
        a.memoizedState = v,
        a.childLanes = xo(e, g, n),
        t.memoizedState = go,
        Cl(e.child, a)) : (Cn(t),
        n = e.child,
        e = n.sibling,
        n = Pt(n, {
            mode: "visible",
            children: a.children
        }),
        n.return = t,
        n.sibling = null,
        e !== null && (g = t.deletions,
        g === null ? (t.deletions = [e],
        t.flags |= 16) : g.push(e)),
        t.child = n,
        t.memoizedState = null,
        n)
    }
    function yo(e, t) {
        return t = Ji({
            mode: "visible",
            children: t
        }, e.mode),
        t.return = e,
        e.child = t
    }
    function Ji(e, t) {
        return e = pt(22, e, null, t),
        e.lanes = 0,
        e
    }
    function vo(e, t, n) {
        return ta(t, e.child, null, n),
        e = yo(t, t.pendingProps.children),
        e.flags |= 2,
        t.memoizedState = null,
        e
    }
    function _d(e, t, n) {
        e.lanes |= t;
        var a = e.alternate;
        a !== null && (a.lanes |= t),
        Mr(e.return, t, n)
    }
    function bo(e, t, n, a, s, c) {
        var g = e.memoizedState;
        g === null ? e.memoizedState = {
            isBackwards: t,
            rendering: null,
            renderingStartTime: 0,
            last: a,
            tail: n,
            tailMode: s,
            treeForkCount: c
        } : (g.isBackwards = t,
        g.rendering = null,
        g.renderingStartTime = 0,
        g.last = a,
        g.tail = n,
        g.tailMode = s,
        g.treeForkCount = c)
    }
    function Td(e, t, n) {
        var a = t.pendingProps
          , s = a.revealOrder
          , c = a.tail;
        a = a.children;
        var g = Be.current
          , v = (g & 2) !== 0;
        if (v ? (g = g & 1 | 2,
        t.flags |= 128) : g &= 1,
        Z(Be, g),
        Pe(e, t, a, n),
        a = ve ? hl : 0,
        !v && e !== null && (e.flags & 128) !== 0)
            e: for (e = t.child; e !== null; ) {
                if (e.tag === 13)
                    e.memoizedState !== null && _d(e, n, t);
                else if (e.tag === 19)
                    _d(e, n, t);
                else if (e.child !== null) {
                    e.child.return = e,
                    e = e.child;
                    continue
                }
                if (e === t)
                    break e;
                for (; e.sibling === null; ) {
                    if (e.return === null || e.return === t)
                        break e;
                    e = e.return
                }
                e.sibling.return = e.return,
                e = e.sibling
            }
        switch (s) {
        case "forwards":
            for (n = t.child,
            s = null; n !== null; )
                e = n.alternate,
                e !== null && qi(e) === null && (s = n),
                n = n.sibling;
            n = s,
            n === null ? (s = t.child,
            t.child = null) : (s = n.sibling,
            n.sibling = null),
            bo(t, !1, s, n, c, a);
            break;
        case "backwards":
        case "unstable_legacy-backwards":
            for (n = null,
            s = t.child,
            t.child = null; s !== null; ) {
                if (e = s.alternate,
                e !== null && qi(e) === null) {
                    t.child = s;
                    break
                }
                e = s.sibling,
                s.sibling = n,
                n = s,
                s = e
            }
            bo(t, !0, n, null, c, a);
            break;
        case "together":
            bo(t, !1, null, null, void 0, a);
            break;
        default:
            t.memoizedState = null
        }
        return t.child
    }
    function sn(e, t, n) {
        if (e !== null && (t.dependencies = e.dependencies),
        On |= t.lanes,
        (n & t.childLanes) === 0)
            if (e !== null) {
                if (ja(e, t, n, !1),
                (n & t.childLanes) === 0)
                    return null
            } else
                return null;
        if (e !== null && t.child !== e.child)
            throw Error(u(153));
        if (t.child !== null) {
            for (e = t.child,
            n = Pt(e, e.pendingProps),
            t.child = n,
            n.return = t; e.sibling !== null; )
                e = e.sibling,
                n = n.sibling = Pt(e, e.pendingProps),
                n.return = t;
            n.sibling = null
        }
        return t.child
    }
    function wo(e, t) {
        return (e.lanes & t) !== 0 ? !0 : (e = e.dependencies,
        !!(e !== null && Ai(e)))
    }
    function Y0(e, t, n) {
        switch (t.tag) {
        case 3:
            at(t, t.stateNode.containerInfo),
            Sn(t, Ge, e.memoizedState.cache),
            Jn();
            break;
        case 27:
        case 5:
            Ia(t);
            break;
        case 4:
            at(t, t.stateNode.containerInfo);
            break;
        case 10:
            Sn(t, t.type, t.memoizedProps.value);
            break;
        case 31:
            if (t.memoizedState !== null)
                return t.flags |= 128,
                Xr(t),
                null;
            break;
        case 13:
            var a = t.memoizedState;
            if (a !== null)
                return a.dehydrated !== null ? (Cn(t),
                t.flags |= 128,
                null) : (n & t.child.childLanes) !== 0 ? Cd(e, t, n) : (Cn(t),
                e = sn(e, t, n),
                e !== null ? e.sibling : null);
            Cn(t);
            break;
        case 19:
            var s = (e.flags & 128) !== 0;
            if (a = (n & t.childLanes) !== 0,
            a || (ja(e, t, n, !1),
            a = (n & t.childLanes) !== 0),
            s) {
                if (a)
                    return Td(e, t, n);
                t.flags |= 128
            }
            if (s = t.memoizedState,
            s !== null && (s.rendering = null,
            s.tail = null,
            s.lastEffect = null),
            Z(Be, Be.current),
            a)
                break;
            return null;
        case 22:
            return t.lanes = 0,
            bd(e, t, n, t.pendingProps);
        case 24:
            Sn(t, Ge, e.memoizedState.cache)
        }
        return sn(e, t, n)
    }
    function Ad(e, t, n) {
        if (e !== null)
            if (e.memoizedProps !== t.pendingProps)
                Ve = !0;
            else {
                if (!wo(e, n) && (t.flags & 128) === 0)
                    return Ve = !1,
                    Y0(e, t, n);
                Ve = (e.flags & 131072) !== 0
            }
        else
            Ve = !1,
            ve && (t.flags & 1048576) !== 0 && rf(t, hl, t.index);
        switch (t.lanes = 0,
        t.tag) {
        case 16:
            e: {
                var a = t.pendingProps;
                if (e = Pn(t.elementType),
                t.type = e,
                typeof e == "function")
                    Er(e) ? (a = aa(e, a),
                    t.tag = 1,
                    t = Nd(null, t, e, a, n)) : (t.tag = 0,
                    t = mo(null, t, e, a, n));
                else {
                    if (e != null) {
                        var s = e.$$typeof;
                        if (s === F) {
                            t.tag = 11,
                            t = xd(null, t, e, a, n);
                            break e
                        } else if (s === I) {
                            t.tag = 14,
                            t = yd(null, t, e, a, n);
                            break e
                        }
                    }
                    throw t = ue(e) || e,
                    Error(u(306, t, ""))
                }
            }
            return t;
        case 0:
            return mo(e, t, t.type, t.pendingProps, n);
        case 1:
            return a = t.type,
            s = aa(a, t.pendingProps),
            Nd(e, t, a, s, n);
        case 3:
            e: {
                if (at(t, t.stateNode.containerInfo),
                e === null)
                    throw Error(u(387));
                a = t.pendingProps;
                var c = t.memoizedState;
                s = c.element,
                kr(e, t),
                wl(t, a, null, n);
                var g = t.memoizedState;
                if (a = g.cache,
                Sn(t, Ge, a),
                a !== c.cache && Dr(t, [Ge], n, !0),
                bl(),
                a = g.element,
                c.isDehydrated)
                    if (c = {
                        element: a,
                        isDehydrated: !1,
                        cache: g.cache
                    },
                    t.updateQueue.baseState = c,
                    t.memoizedState = c,
                    t.flags & 256) {
                        t = Ed(e, t, a, n);
                        break e
                    } else if (a !== s) {
                        s = Et(Error(u(424)), t),
                        ml(s),
                        t = Ed(e, t, a, n);
                        break e
                    } else
                        for (e = t.stateNode.containerInfo,
                        e.nodeType === 9 ? e = e.body : e = e.nodeName === "HTML" ? e.ownerDocument.body : e,
                        Me = Ot(e.firstChild),
                        We = t,
                        ve = !0,
                        bn = null,
                        Tt = !0,
                        n = bf(t, null, a, n),
                        t.child = n; n; )
                            n.flags = n.flags & -3 | 4096,
                            n = n.sibling;
                else {
                    if (Jn(),
                    a === s) {
                        t = sn(e, t, n);
                        break e
                    }
                    Pe(e, t, a, n)
                }
                t = t.child
            }
            return t;
        case 26:
            return Fi(e, t),
            e === null ? (n = kh(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : ve || (n = t.type,
            e = t.pendingProps,
            a = fs(de.current).createElement(n),
            a[$e] = t,
            a[it] = e,
            et(a, n, e),
            Ke(a),
            t.stateNode = a) : t.memoizedState = kh(t.type, e.memoizedProps, t.pendingProps, e.memoizedState),
            null;
        case 27:
            return Ia(t),
            e === null && ve && (a = t.stateNode = qh(t.type, t.pendingProps, de.current),
            We = t,
            Tt = !0,
            s = Me,
            zn(t.type) ? (eu = s,
            Me = Ot(a.firstChild)) : Me = s),
            Pe(e, t, t.pendingProps.children, n),
            Fi(e, t),
            e === null && (t.flags |= 4194304),
            t.child;
        case 5:
            return e === null && ve && ((s = a = Me) && (a = yx(a, t.type, t.pendingProps, Tt),
            a !== null ? (t.stateNode = a,
            We = t,
            Me = Ot(a.firstChild),
            Tt = !1,
            s = !0) : s = !1),
            s || wn(t)),
            Ia(t),
            s = t.type,
            c = t.pendingProps,
            g = e !== null ? e.memoizedProps : null,
            a = c.children,
            Jo(s, c) ? a = null : g !== null && Jo(s, g) && (t.flags |= 32),
            t.memoizedState !== null && (s = Kr(e, t, M0, null, null, n),
            Gl._currentValue = s),
            Fi(e, t),
            Pe(e, t, a, n),
            t.child;
        case 6:
            return e === null && ve && ((e = n = Me) && (n = vx(n, t.pendingProps, Tt),
            n !== null ? (t.stateNode = n,
            We = t,
            Me = null,
            e = !0) : e = !1),
            e || wn(t)),
            null;
        case 13:
            return Cd(e, t, n);
        case 4:
            return at(t, t.stateNode.containerInfo),
            a = t.pendingProps,
            e === null ? t.child = ta(t, null, a, n) : Pe(e, t, a, n),
            t.child;
        case 11:
            return xd(e, t, t.type, t.pendingProps, n);
        case 7:
            return Pe(e, t, t.pendingProps, n),
            t.child;
        case 8:
            return Pe(e, t, t.pendingProps.children, n),
            t.child;
        case 12:
            return Pe(e, t, t.pendingProps.children, n),
            t.child;
        case 10:
            return a = t.pendingProps,
            Sn(t, t.type, a.value),
            Pe(e, t, a.children, n),
            t.child;
        case 9:
            return s = t.type._context,
            a = t.pendingProps.children,
            Wn(t),
            s = Ie(s),
            a = a(s),
            t.flags |= 1,
            Pe(e, t, a, n),
            t.child;
        case 14:
            return yd(e, t, t.type, t.pendingProps, n);
        case 15:
            return vd(e, t, t.type, t.pendingProps, n);
        case 19:
            return Td(e, t, n);
        case 31:
            return G0(e, t, n);
        case 22:
            return bd(e, t, n, t.pendingProps);
        case 24:
            return Wn(t),
            a = Ie(Ge),
            e === null ? (s = qr(),
            s === null && (s = Le,
            c = zr(),
            s.pooledCache = c,
            c.refCount++,
            c !== null && (s.pooledCacheLanes |= n),
            s = c),
            t.memoizedState = {
                parent: a,
                cache: s
            },
            Br(t),
            Sn(t, Ge, s)) : ((e.lanes & n) !== 0 && (kr(e, t),
            wl(t, null, null, n),
            bl()),
            s = e.memoizedState,
            c = t.memoizedState,
            s.parent !== a ? (s = {
                parent: a,
                cache: a
            },
            t.memoizedState = s,
            t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = s),
            Sn(t, Ge, a)) : (a = c.cache,
            Sn(t, Ge, a),
            a !== s.cache && Dr(t, [Ge], n, !0))),
            Pe(e, t, t.pendingProps.children, n),
            t.child;
        case 29:
            throw t.pendingProps
        }
        throw Error(u(156, t.tag))
    }
    function rn(e) {
        e.flags |= 4
    }
    function So(e, t, n, a, s) {
        if ((t = (e.mode & 32) !== 0) && (t = !1),
        t) {
            if (e.flags |= 16777216,
            (s & 335544128) === s)
                if (e.stateNode.complete)
                    e.flags |= 8192;
                else if (nh())
                    e.flags |= 8192;
                else
                    throw ea = Mi,
                    Hr
        } else
            e.flags &= -16777217
    }
    function Od(e, t) {
        if (t.type !== "stylesheet" || (t.state.loading & 4) !== 0)
            e.flags &= -16777217;
        else if (e.flags |= 16777216,
        !Xh(t))
            if (nh())
                e.flags |= 8192;
            else
                throw ea = Mi,
                Hr
    }
    function $i(e, t) {
        t !== null && (e.flags |= 4),
        e.flags & 16384 && (t = e.tag !== 22 ? oc() : 536870912,
        e.lanes |= t,
        za |= t)
    }
    function _l(e, t) {
        if (!ve)
            switch (e.tailMode) {
            case "hidden":
                t = e.tail;
                for (var n = null; t !== null; )
                    t.alternate !== null && (n = t),
                    t = t.sibling;
                n === null ? e.tail = null : n.sibling = null;
                break;
            case "collapsed":
                n = e.tail;
                for (var a = null; n !== null; )
                    n.alternate !== null && (a = n),
                    n = n.sibling;
                a === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : a.sibling = null
            }
    }
    function De(e) {
        var t = e.alternate !== null && e.alternate.child === e.child
          , n = 0
          , a = 0;
        if (t)
            for (var s = e.child; s !== null; )
                n |= s.lanes | s.childLanes,
                a |= s.subtreeFlags & 65011712,
                a |= s.flags & 65011712,
                s.return = e,
                s = s.sibling;
        else
            for (s = e.child; s !== null; )
                n |= s.lanes | s.childLanes,
                a |= s.subtreeFlags,
                a |= s.flags,
                s.return = e,
                s = s.sibling;
        return e.subtreeFlags |= a,
        e.childLanes = n,
        t
    }
    function V0(e, t, n) {
        var a = t.pendingProps;
        switch (Ar(t),
        t.tag) {
        case 16:
        case 15:
        case 0:
        case 11:
        case 7:
        case 8:
        case 12:
        case 9:
        case 14:
            return De(t),
            null;
        case 1:
            return De(t),
            null;
        case 3:
            return n = t.stateNode,
            a = null,
            e !== null && (a = e.memoizedState.cache),
            t.memoizedState.cache !== a && (t.flags |= 2048),
            nn(Ge),
            He(),
            n.pendingContext && (n.context = n.pendingContext,
            n.pendingContext = null),
            (e === null || e.child === null) && (Sa(t) ? rn(t) : e === null || e.memoizedState.isDehydrated && (t.flags & 256) === 0 || (t.flags |= 1024,
            Rr())),
            De(t),
            null;
        case 26:
            var s = t.type
              , c = t.memoizedState;
            return e === null ? (rn(t),
            c !== null ? (De(t),
            Od(t, c)) : (De(t),
            So(t, s, null, a, n))) : c ? c !== e.memoizedState ? (rn(t),
            De(t),
            Od(t, c)) : (De(t),
            t.flags &= -16777217) : (e = e.memoizedProps,
            e !== a && rn(t),
            De(t),
            So(t, s, e, a, n)),
            null;
        case 27:
            if (ri(t),
            n = de.current,
            s = t.type,
            e !== null && t.stateNode != null)
                e.memoizedProps !== a && rn(t);
            else {
                if (!a) {
                    if (t.stateNode === null)
                        throw Error(u(166));
                    return De(t),
                    null
                }
                e = J.current,
                Sa(t) ? uf(t) : (e = qh(s, a, n),
                t.stateNode = e,
                rn(t))
            }
            return De(t),
            null;
        case 5:
            if (ri(t),
            s = t.type,
            e !== null && t.stateNode != null)
                e.memoizedProps !== a && rn(t);
            else {
                if (!a) {
                    if (t.stateNode === null)
                        throw Error(u(166));
                    return De(t),
                    null
                }
                if (c = J.current,
                Sa(t))
                    uf(t);
                else {
                    var g = fs(de.current);
                    switch (c) {
                    case 1:
                        c = g.createElementNS("http://www.w3.org/2000/svg", s);
                        break;
                    case 2:
                        c = g.createElementNS("http://www.w3.org/1998/Math/MathML", s);
                        break;
                    default:
                        switch (s) {
                        case "svg":
                            c = g.createElementNS("http://www.w3.org/2000/svg", s);
                            break;
                        case "math":
                            c = g.createElementNS("http://www.w3.org/1998/Math/MathML", s);
                            break;
                        case "script":
                            c = g.createElement("div"),
                            c.innerHTML = "<script><\/script>",
                            c = c.removeChild(c.firstChild);
                            break;
                        case "select":
                            c = typeof a.is == "string" ? g.createElement("select", {
                                is: a.is
                            }) : g.createElement("select"),
                            a.multiple ? c.multiple = !0 : a.size && (c.size = a.size);
                            break;
                        default:
                            c = typeof a.is == "string" ? g.createElement(s, {
                                is: a.is
                            }) : g.createElement(s)
                        }
                    }
                    c[$e] = t,
                    c[it] = a;
                    e: for (g = t.child; g !== null; ) {
                        if (g.tag === 5 || g.tag === 6)
                            c.appendChild(g.stateNode);
                        else if (g.tag !== 4 && g.tag !== 27 && g.child !== null) {
                            g.child.return = g,
                            g = g.child;
                            continue
                        }
                        if (g === t)
                            break e;
                        for (; g.sibling === null; ) {
                            if (g.return === null || g.return === t)
                                break e;
                            g = g.return
                        }
                        g.sibling.return = g.return,
                        g = g.sibling
                    }
                    t.stateNode = c;
                    e: switch (et(c, s, a),
                    s) {
                    case "button":
                    case "input":
                    case "select":
                    case "textarea":
                        a = !!a.autoFocus;
                        break e;
                    case "img":
                        a = !0;
                        break e;
                    default:
                        a = !1
                    }
                    a && rn(t)
                }
            }
            return De(t),
            So(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n),
            null;
        case 6:
            if (e && t.stateNode != null)
                e.memoizedProps !== a && rn(t);
            else {
                if (typeof a != "string" && t.stateNode === null)
                    throw Error(u(166));
                if (e = de.current,
                Sa(t)) {
                    if (e = t.stateNode,
                    n = t.memoizedProps,
                    a = null,
                    s = We,
                    s !== null)
                        switch (s.tag) {
                        case 27:
                        case 5:
                            a = s.memoizedProps
                        }
                    e[$e] = t,
                    e = !!(e.nodeValue === n || a !== null && a.suppressHydrationWarning === !0 || Ch(e.nodeValue, n)),
                    e || wn(t, !0)
                } else
                    e = fs(e).createTextNode(a),
                    e[$e] = t,
                    t.stateNode = e
            }
            return De(t),
            null;
        case 31:
            if (n = t.memoizedState,
            e === null || e.memoizedState !== null) {
                if (a = Sa(t),
                n !== null) {
                    if (e === null) {
                        if (!a)
                            throw Error(u(318));
                        if (e = t.memoizedState,
                        e = e !== null ? e.dehydrated : null,
                        !e)
                            throw Error(u(557));
                        e[$e] = t
                    } else
                        Jn(),
                        (t.flags & 128) === 0 && (t.memoizedState = null),
                        t.flags |= 4;
                    De(t),
                    e = !1
                } else
                    n = Rr(),
                    e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n),
                    e = !0;
                if (!e)
                    return t.flags & 256 ? (yt(t),
                    t) : (yt(t),
                    null);
                if ((t.flags & 128) !== 0)
                    throw Error(u(558))
            }
            return De(t),
            null;
        case 13:
            if (a = t.memoizedState,
            e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
                if (s = Sa(t),
                a !== null && a.dehydrated !== null) {
                    if (e === null) {
                        if (!s)
                            throw Error(u(318));
                        if (s = t.memoizedState,
                        s = s !== null ? s.dehydrated : null,
                        !s)
                            throw Error(u(317));
                        s[$e] = t
                    } else
                        Jn(),
                        (t.flags & 128) === 0 && (t.memoizedState = null),
                        t.flags |= 4;
                    De(t),
                    s = !1
                } else
                    s = Rr(),
                    e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = s),
                    s = !0;
                if (!s)
                    return t.flags & 256 ? (yt(t),
                    t) : (yt(t),
                    null)
            }
            return yt(t),
            (t.flags & 128) !== 0 ? (t.lanes = n,
            t) : (n = a !== null,
            e = e !== null && e.memoizedState !== null,
            n && (a = t.child,
            s = null,
            a.alternate !== null && a.alternate.memoizedState !== null && a.alternate.memoizedState.cachePool !== null && (s = a.alternate.memoizedState.cachePool.pool),
            c = null,
            a.memoizedState !== null && a.memoizedState.cachePool !== null && (c = a.memoizedState.cachePool.pool),
            c !== s && (a.flags |= 2048)),
            n !== e && n && (t.child.flags |= 8192),
            $i(t, t.updateQueue),
            De(t),
            null);
        case 4:
            return He(),
            e === null && Qo(t.stateNode.containerInfo),
            De(t),
            null;
        case 10:
            return nn(t.type),
            De(t),
            null;
        case 19:
            if (H(Be),
            a = t.memoizedState,
            a === null)
                return De(t),
                null;
            if (s = (t.flags & 128) !== 0,
            c = a.rendering,
            c === null)
                if (s)
                    _l(a, !1);
                else {
                    if (qe !== 0 || e !== null && (e.flags & 128) !== 0)
                        for (e = t.child; e !== null; ) {
                            if (c = qi(e),
                            c !== null) {
                                for (t.flags |= 128,
                                _l(a, !1),
                                e = c.updateQueue,
                                t.updateQueue = e,
                                $i(t, e),
                                t.subtreeFlags = 0,
                                e = n,
                                n = t.child; n !== null; )
                                    af(n, e),
                                    n = n.sibling;
                                return Z(Be, Be.current & 1 | 2),
                                ve && en(t, a.treeForkCount),
                                t.child
                            }
                            e = e.sibling
                        }
                    a.tail !== null && dt() > ts && (t.flags |= 128,
                    s = !0,
                    _l(a, !1),
                    t.lanes = 4194304)
                }
            else {
                if (!s)
                    if (e = qi(c),
                    e !== null) {
                        if (t.flags |= 128,
                        s = !0,
                        e = e.updateQueue,
                        t.updateQueue = e,
                        $i(t, e),
                        _l(a, !0),
                        a.tail === null && a.tailMode === "hidden" && !c.alternate && !ve)
                            return De(t),
                            null
                    } else
                        2 * dt() - a.renderingStartTime > ts && n !== 536870912 && (t.flags |= 128,
                        s = !0,
                        _l(a, !1),
                        t.lanes = 4194304);
                a.isBackwards ? (c.sibling = t.child,
                t.child = c) : (e = a.last,
                e !== null ? e.sibling = c : t.child = c,
                a.last = c)
            }
            return a.tail !== null ? (e = a.tail,
            a.rendering = e,
            a.tail = e.sibling,
            a.renderingStartTime = dt(),
            e.sibling = null,
            n = Be.current,
            Z(Be, s ? n & 1 | 2 : n & 1),
            ve && en(t, a.treeForkCount),
            e) : (De(t),
            null);
        case 22:
        case 23:
            return yt(t),
            Qr(),
            a = t.memoizedState !== null,
            e !== null ? e.memoizedState !== null !== a && (t.flags |= 8192) : a && (t.flags |= 8192),
            a ? (n & 536870912) !== 0 && (t.flags & 128) === 0 && (De(t),
            t.subtreeFlags & 6 && (t.flags |= 8192)) : De(t),
            n = t.updateQueue,
            n !== null && $i(t, n.retryQueue),
            n = null,
            e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool),
            a = null,
            t.memoizedState !== null && t.memoizedState.cachePool !== null && (a = t.memoizedState.cachePool.pool),
            a !== n && (t.flags |= 2048),
            e !== null && H(In),
            null;
        case 24:
            return n = null,
            e !== null && (n = e.memoizedState.cache),
            t.memoizedState.cache !== n && (t.flags |= 2048),
            nn(Ge),
            De(t),
            null;
        case 25:
            return null;
        case 30:
            return null
        }
        throw Error(u(156, t.tag))
    }
    function Q0(e, t) {
        switch (Ar(t),
        t.tag) {
        case 1:
            return e = t.flags,
            e & 65536 ? (t.flags = e & -65537 | 128,
            t) : null;
        case 3:
            return nn(Ge),
            He(),
            e = t.flags,
            (e & 65536) !== 0 && (e & 128) === 0 ? (t.flags = e & -65537 | 128,
            t) : null;
        case 26:
        case 27:
        case 5:
            return ri(t),
            null;
        case 31:
            if (t.memoizedState !== null) {
                if (yt(t),
                t.alternate === null)
                    throw Error(u(340));
                Jn()
            }
            return e = t.flags,
            e & 65536 ? (t.flags = e & -65537 | 128,
            t) : null;
        case 13:
            if (yt(t),
            e = t.memoizedState,
            e !== null && e.dehydrated !== null) {
                if (t.alternate === null)
                    throw Error(u(340));
                Jn()
            }
            return e = t.flags,
            e & 65536 ? (t.flags = e & -65537 | 128,
            t) : null;
        case 19:
            return H(Be),
            null;
        case 4:
            return He(),
            null;
        case 10:
            return nn(t.type),
            null;
        case 22:
        case 23:
            return yt(t),
            Qr(),
            e !== null && H(In),
            e = t.flags,
            e & 65536 ? (t.flags = e & -65537 | 128,
            t) : null;
        case 24:
            return nn(Ge),
            null;
        case 25:
            return null;
        default:
            return null
        }
    }
    function Rd(e, t) {
        switch (Ar(t),
        t.tag) {
        case 3:
            nn(Ge),
            He();
            break;
        case 26:
        case 27:
        case 5:
            ri(t);
            break;
        case 4:
            He();
            break;
        case 31:
            t.memoizedState !== null && yt(t);
            break;
        case 13:
            yt(t);
            break;
        case 19:
            H(Be);
            break;
        case 10:
            nn(t.type);
            break;
        case 22:
        case 23:
            yt(t),
            Qr(),
            e !== null && H(In);
            break;
        case 24:
            nn(Ge)
        }
    }
    function Tl(e, t) {
        try {
            var n = t.updateQueue
              , a = n !== null ? n.lastEffect : null;
            if (a !== null) {
                var s = a.next;
                n = s;
                do {
                    if ((n.tag & e) === e) {
                        a = void 0;
                        var c = n.create
                          , g = n.inst;
                        a = c(),
                        g.destroy = a
                    }
                    n = n.next
                } while (n !== s)
            }
        } catch (v) {
            Te(t, t.return, v)
        }
    }
    function Tn(e, t, n) {
        try {
            var a = t.updateQueue
              , s = a !== null ? a.lastEffect : null;
            if (s !== null) {
                var c = s.next;
                a = c;
                do {
                    if ((a.tag & e) === e) {
                        var g = a.inst
                          , v = g.destroy;
                        if (v !== void 0) {
                            g.destroy = void 0,
                            s = t;
                            var E = n
                              , R = v;
                            try {
                                R()
                            } catch (q) {
                                Te(s, E, q)
                            }
                        }
                    }
                    a = a.next
                } while (a !== c)
            }
        } catch (q) {
            Te(t, t.return, q)
        }
    }
    function Ld(e) {
        var t = e.updateQueue;
        if (t !== null) {
            var n = e.stateNode;
            try {
                Sf(t, n)
            } catch (a) {
                Te(e, e.return, a)
            }
        }
    }
    function Md(e, t, n) {
        n.props = aa(e.type, e.memoizedProps),
        n.state = e.memoizedState;
        try {
            n.componentWillUnmount()
        } catch (a) {
            Te(e, t, a)
        }
    }
    function Al(e, t) {
        try {
            var n = e.ref;
            if (n !== null) {
                switch (e.tag) {
                case 26:
                case 27:
                case 5:
                    var a = e.stateNode;
                    break;
                case 30:
                    a = e.stateNode;
                    break;
                default:
                    a = e.stateNode
                }
                typeof n == "function" ? e.refCleanup = n(a) : n.current = a
            }
        } catch (s) {
            Te(e, t, s)
        }
    }
    function kt(e, t) {
        var n = e.ref
          , a = e.refCleanup;
        if (n !== null)
            if (typeof a == "function")
                try {
                    a()
                } catch (s) {
                    Te(e, t, s)
                } finally {
                    e.refCleanup = null,
                    e = e.alternate,
                    e != null && (e.refCleanup = null)
                }
            else if (typeof n == "function")
                try {
                    n(null)
                } catch (s) {
                    Te(e, t, s)
                }
            else
                n.current = null
    }
    function Dd(e) {
        var t = e.type
          , n = e.memoizedProps
          , a = e.stateNode;
        try {
            e: switch (t) {
            case "button":
            case "input":
            case "select":
            case "textarea":
                n.autoFocus && a.focus();
                break e;
            case "img":
                n.src ? a.src = n.src : n.srcSet && (a.srcset = n.srcSet)
            }
        } catch (s) {
            Te(e, e.return, s)
        }
    }
    function jo(e, t, n) {
        try {
            var a = e.stateNode;
            dx(a, e.type, n, t),
            a[it] = t
        } catch (s) {
            Te(e, e.return, s)
        }
    }
    function zd(e) {
        return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && zn(e.type) || e.tag === 4
    }
    function No(e) {
        e: for (; ; ) {
            for (; e.sibling === null; ) {
                if (e.return === null || zd(e.return))
                    return null;
                e = e.return
            }
            for (e.sibling.return = e.return,
            e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18; ) {
                if (e.tag === 27 && zn(e.type) || e.flags & 2 || e.child === null || e.tag === 4)
                    continue e;
                e.child.return = e,
                e = e.child
            }
            if (!(e.flags & 2))
                return e.stateNode
        }
    }
    function Eo(e, t, n) {
        var a = e.tag;
        if (a === 5 || a === 6)
            e = e.stateNode,
            t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(e, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n,
            t.appendChild(e),
            n = n._reactRootContainer,
            n != null || t.onclick !== null || (t.onclick = Wt));
        else if (a !== 4 && (a === 27 && zn(e.type) && (n = e.stateNode,
        t = null),
        e = e.child,
        e !== null))
            for (Eo(e, t, n),
            e = e.sibling; e !== null; )
                Eo(e, t, n),
                e = e.sibling
    }
    function Wi(e, t, n) {
        var a = e.tag;
        if (a === 5 || a === 6)
            e = e.stateNode,
            t ? n.insertBefore(e, t) : n.appendChild(e);
        else if (a !== 4 && (a === 27 && zn(e.type) && (n = e.stateNode),
        e = e.child,
        e !== null))
            for (Wi(e, t, n),
            e = e.sibling; e !== null; )
                Wi(e, t, n),
                e = e.sibling
    }
    function Ud(e) {
        var t = e.stateNode
          , n = e.memoizedProps;
        try {
            for (var a = e.type, s = t.attributes; s.length; )
                t.removeAttributeNode(s[0]);
            et(t, a, n),
            t[$e] = e,
            t[it] = n
        } catch (c) {
            Te(e, e.return, c)
        }
    }
    var on = !1
      , Qe = !1
      , Co = !1
      , qd = typeof WeakSet == "function" ? WeakSet : Set
      , Fe = null;
    function X0(e, t) {
        if (e = e.containerInfo,
        Ko = ys,
        e = Fc(e),
        yr(e)) {
            if ("selectionStart"in e)
                var n = {
                    start: e.selectionStart,
                    end: e.selectionEnd
                };
            else
                e: {
                    n = (n = e.ownerDocument) && n.defaultView || window;
                    var a = n.getSelection && n.getSelection();
                    if (a && a.rangeCount !== 0) {
                        n = a.anchorNode;
                        var s = a.anchorOffset
                          , c = a.focusNode;
                        a = a.focusOffset;
                        try {
                            n.nodeType,
                            c.nodeType
                        } catch {
                            n = null;
                            break e
                        }
                        var g = 0
                          , v = -1
                          , E = -1
                          , R = 0
                          , q = 0
                          , G = e
                          , L = null;
                        t: for (; ; ) {
                            for (var D; G !== n || s !== 0 && G.nodeType !== 3 || (v = g + s),
                            G !== c || a !== 0 && G.nodeType !== 3 || (E = g + a),
                            G.nodeType === 3 && (g += G.nodeValue.length),
                            (D = G.firstChild) !== null; )
                                L = G,
                                G = D;
                            for (; ; ) {
                                if (G === e)
                                    break t;
                                if (L === n && ++R === s && (v = g),
                                L === c && ++q === a && (E = g),
                                (D = G.nextSibling) !== null)
                                    break;
                                G = L,
                                L = G.parentNode
                            }
                            G = D
                        }
                        n = v === -1 || E === -1 ? null : {
                            start: v,
                            end: E
                        }
                    } else
                        n = null
                }
            n = n || {
                start: 0,
                end: 0
            }
        } else
            n = null;
        for (Fo = {
            focusedElem: e,
            selectionRange: n
        },
        ys = !1,
        Fe = t; Fe !== null; )
            if (t = Fe,
            e = t.child,
            (t.subtreeFlags & 1028) !== 0 && e !== null)
                e.return = t,
                Fe = e;
            else
                for (; Fe !== null; ) {
                    switch (t = Fe,
                    c = t.alternate,
                    e = t.flags,
                    t.tag) {
                    case 0:
                        if ((e & 4) !== 0 && (e = t.updateQueue,
                        e = e !== null ? e.events : null,
                        e !== null))
                            for (n = 0; n < e.length; n++)
                                s = e[n],
                                s.ref.impl = s.nextImpl;
                        break;
                    case 11:
                    case 15:
                        break;
                    case 1:
                        if ((e & 1024) !== 0 && c !== null) {
                            e = void 0,
                            n = t,
                            s = c.memoizedProps,
                            c = c.memoizedState,
                            a = n.stateNode;
                            try {
                                var $ = aa(n.type, s);
                                e = a.getSnapshotBeforeUpdate($, c),
                                a.__reactInternalSnapshotBeforeUpdate = e
                            } catch (ae) {
                                Te(n, n.return, ae)
                            }
                        }
                        break;
                    case 3:
                        if ((e & 1024) !== 0) {
                            if (e = t.stateNode.containerInfo,
                            n = e.nodeType,
                            n === 9)
                                Wo(e);
                            else if (n === 1)
                                switch (e.nodeName) {
                                case "HEAD":
                                case "HTML":
                                case "BODY":
                                    Wo(e);
                                    break;
                                default:
                                    e.textContent = ""
                                }
                        }
                        break;
                    case 5:
                    case 26:
                    case 27:
                    case 6:
                    case 4:
                    case 17:
                        break;
                    default:
                        if ((e & 1024) !== 0)
                            throw Error(u(163))
                    }
                    if (e = t.sibling,
                    e !== null) {
                        e.return = t.return,
                        Fe = e;
                        break
                    }
                    Fe = t.return
                }
    }
    function Hd(e, t, n) {
        var a = n.flags;
        switch (n.tag) {
        case 0:
        case 11:
        case 15:
            cn(e, n),
            a & 4 && Tl(5, n);
            break;
        case 1:
            if (cn(e, n),
            a & 4)
                if (e = n.stateNode,
                t === null)
                    try {
                        e.componentDidMount()
                    } catch (g) {
                        Te(n, n.return, g)
                    }
                else {
                    var s = aa(n.type, t.memoizedProps);
                    t = t.memoizedState;
                    try {
                        e.componentDidUpdate(s, t, e.__reactInternalSnapshotBeforeUpdate)
                    } catch (g) {
                        Te(n, n.return, g)
                    }
                }
            a & 64 && Ld(n),
            a & 512 && Al(n, n.return);
            break;
        case 3:
            if (cn(e, n),
            a & 64 && (e = n.updateQueue,
            e !== null)) {
                if (t = null,
                n.child !== null)
                    switch (n.child.tag) {
                    case 27:
                    case 5:
                        t = n.child.stateNode;
                        break;
                    case 1:
                        t = n.child.stateNode
                    }
                try {
                    Sf(e, t)
                } catch (g) {
                    Te(n, n.return, g)
                }
            }
            break;
        case 27:
            t === null && a & 4 && Ud(n);
        case 26:
        case 5:
            cn(e, n),
            t === null && a & 4 && Dd(n),
            a & 512 && Al(n, n.return);
            break;
        case 12:
            cn(e, n);
            break;
        case 31:
            cn(e, n),
            a & 4 && Gd(e, n);
            break;
        case 13:
            cn(e, n),
            a & 4 && Yd(e, n),
            a & 64 && (e = n.memoizedState,
            e !== null && (e = e.dehydrated,
            e !== null && (n = ex.bind(null, n),
            bx(e, n))));
            break;
        case 22:
            if (a = n.memoizedState !== null || on,
            !a) {
                t = t !== null && t.memoizedState !== null || Qe,
                s = on;
                var c = Qe;
                on = a,
                (Qe = t) && !c ? fn(e, n, (n.subtreeFlags & 8772) !== 0) : cn(e, n),
                on = s,
                Qe = c
            }
            break;
        case 30:
            break;
        default:
            cn(e, n)
        }
    }
    function Bd(e) {
        var t = e.alternate;
        t !== null && (e.alternate = null,
        Bd(t)),
        e.child = null,
        e.deletions = null,
        e.sibling = null,
        e.tag === 5 && (t = e.stateNode,
        t !== null && tr(t)),
        e.stateNode = null,
        e.return = null,
        e.dependencies = null,
        e.memoizedProps = null,
        e.memoizedState = null,
        e.pendingProps = null,
        e.stateNode = null,
        e.updateQueue = null
    }
    var ze = null
      , rt = !1;
    function un(e, t, n) {
        for (n = n.child; n !== null; )
            kd(e, t, n),
            n = n.sibling
    }
    function kd(e, t, n) {
        if (ht && typeof ht.onCommitFiberUnmount == "function")
            try {
                ht.onCommitFiberUnmount(Pa, n)
            } catch {}
        switch (n.tag) {
        case 26:
            Qe || kt(n, t),
            un(e, t, n),
            n.memoizedState ? n.memoizedState.count-- : n.stateNode && (n = n.stateNode,
            n.parentNode.removeChild(n));
            break;
        case 27:
            Qe || kt(n, t);
            var a = ze
              , s = rt;
            zn(n.type) && (ze = n.stateNode,
            rt = !1),
            un(e, t, n),
            Hl(n.stateNode),
            ze = a,
            rt = s;
            break;
        case 5:
            Qe || kt(n, t);
        case 6:
            if (a = ze,
            s = rt,
            ze = null,
            un(e, t, n),
            ze = a,
            rt = s,
            ze !== null)
                if (rt)
                    try {
                        (ze.nodeType === 9 ? ze.body : ze.nodeName === "HTML" ? ze.ownerDocument.body : ze).removeChild(n.stateNode)
                    } catch (c) {
                        Te(n, t, c)
                    }
                else
                    try {
                        ze.removeChild(n.stateNode)
                    } catch (c) {
                        Te(n, t, c)
                    }
            break;
        case 18:
            ze !== null && (rt ? (e = ze,
            Lh(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode),
            Va(e)) : Lh(ze, n.stateNode));
            break;
        case 4:
            a = ze,
            s = rt,
            ze = n.stateNode.containerInfo,
            rt = !0,
            un(e, t, n),
            ze = a,
            rt = s;
            break;
        case 0:
        case 11:
        case 14:
        case 15:
            Tn(2, n, t),
            Qe || Tn(4, n, t),
            un(e, t, n);
            break;
        case 1:
            Qe || (kt(n, t),
            a = n.stateNode,
            typeof a.componentWillUnmount == "function" && Md(n, t, a)),
            un(e, t, n);
            break;
        case 21:
            un(e, t, n);
            break;
        case 22:
            Qe = (a = Qe) || n.memoizedState !== null,
            un(e, t, n),
            Qe = a;
            break;
        default:
            un(e, t, n)
        }
    }
    function Gd(e, t) {
        if (t.memoizedState === null && (e = t.alternate,
        e !== null && (e = e.memoizedState,
        e !== null))) {
            e = e.dehydrated;
            try {
                Va(e)
            } catch (n) {
                Te(t, t.return, n)
            }
        }
    }
    function Yd(e, t) {
        if (t.memoizedState === null && (e = t.alternate,
        e !== null && (e = e.memoizedState,
        e !== null && (e = e.dehydrated,
        e !== null))))
            try {
                Va(e)
            } catch (n) {
                Te(t, t.return, n)
            }
    }
    function Z0(e) {
        switch (e.tag) {
        case 31:
        case 13:
        case 19:
            var t = e.stateNode;
            return t === null && (t = e.stateNode = new qd),
            t;
        case 22:
            return e = e.stateNode,
            t = e._retryCache,
            t === null && (t = e._retryCache = new qd),
            t;
        default:
            throw Error(u(435, e.tag))
        }
    }
    function Ii(e, t) {
        var n = Z0(e);
        t.forEach(function(a) {
            if (!n.has(a)) {
                n.add(a);
                var s = tx.bind(null, e, a);
                a.then(s, s)
            }
        })
    }
    function ot(e, t) {
        var n = t.deletions;
        if (n !== null)
            for (var a = 0; a < n.length; a++) {
                var s = n[a]
                  , c = e
                  , g = t
                  , v = g;
                e: for (; v !== null; ) {
                    switch (v.tag) {
                    case 27:
                        if (zn(v.type)) {
                            ze = v.stateNode,
                            rt = !1;
                            break e
                        }
                        break;
                    case 5:
                        ze = v.stateNode,
                        rt = !1;
                        break e;
                    case 3:
                    case 4:
                        ze = v.stateNode.containerInfo,
                        rt = !0;
                        break e
                    }
                    v = v.return
                }
                if (ze === null)
                    throw Error(u(160));
                kd(c, g, s),
                ze = null,
                rt = !1,
                c = s.alternate,
                c !== null && (c.return = null),
                s.return = null
            }
        if (t.subtreeFlags & 13886)
            for (t = t.child; t !== null; )
                Vd(t, e),
                t = t.sibling
    }
    var Dt = null;
    function Vd(e, t) {
        var n = e.alternate
          , a = e.flags;
        switch (e.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
            ot(t, e),
            ut(e),
            a & 4 && (Tn(3, e, e.return),
            Tl(3, e),
            Tn(5, e, e.return));
            break;
        case 1:
            ot(t, e),
            ut(e),
            a & 512 && (Qe || n === null || kt(n, n.return)),
            a & 64 && on && (e = e.updateQueue,
            e !== null && (a = e.callbacks,
            a !== null && (n = e.shared.hiddenCallbacks,
            e.shared.hiddenCallbacks = n === null ? a : n.concat(a))));
            break;
        case 26:
            var s = Dt;
            if (ot(t, e),
            ut(e),
            a & 512 && (Qe || n === null || kt(n, n.return)),
            a & 4) {
                var c = n !== null ? n.memoizedState : null;
                if (a = e.memoizedState,
                n === null)
                    if (a === null)
                        if (e.stateNode === null) {
                            e: {
                                a = e.type,
                                n = e.memoizedProps,
                                s = s.ownerDocument || s;
                                t: switch (a) {
                                case "title":
                                    c = s.getElementsByTagName("title")[0],
                                    (!c || c[nl] || c[$e] || c.namespaceURI === "http://www.w3.org/2000/svg" || c.hasAttribute("itemprop")) && (c = s.createElement(a),
                                    s.head.insertBefore(c, s.querySelector("head > title"))),
                                    et(c, a, n),
                                    c[$e] = e,
                                    Ke(c),
                                    a = c;
                                    break e;
                                case "link":
                                    var g = Vh("link", "href", s).get(a + (n.href || ""));
                                    if (g) {
                                        for (var v = 0; v < g.length; v++)
                                            if (c = g[v],
                                            c.getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && c.getAttribute("rel") === (n.rel == null ? null : n.rel) && c.getAttribute("title") === (n.title == null ? null : n.title) && c.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
                                                g.splice(v, 1);
                                                break t
                                            }
                                    }
                                    c = s.createElement(a),
                                    et(c, a, n),
                                    s.head.appendChild(c);
                                    break;
                                case "meta":
                                    if (g = Vh("meta", "content", s).get(a + (n.content || ""))) {
                                        for (v = 0; v < g.length; v++)
                                            if (c = g[v],
                                            c.getAttribute("content") === (n.content == null ? null : "" + n.content) && c.getAttribute("name") === (n.name == null ? null : n.name) && c.getAttribute("property") === (n.property == null ? null : n.property) && c.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && c.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
                                                g.splice(v, 1);
                                                break t
                                            }
                                    }
                                    c = s.createElement(a),
                                    et(c, a, n),
                                    s.head.appendChild(c);
                                    break;
                                default:
                                    throw Error(u(468, a))
                                }
                                c[$e] = e,
                                Ke(c),
                                a = c
                            }
                            e.stateNode = a
                        } else
                            Qh(s, e.type, e.stateNode);
                    else
                        e.stateNode = Yh(s, a, e.memoizedProps);
                else
                    c !== a ? (c === null ? n.stateNode !== null && (n = n.stateNode,
                    n.parentNode.removeChild(n)) : c.count--,
                    a === null ? Qh(s, e.type, e.stateNode) : Yh(s, a, e.memoizedProps)) : a === null && e.stateNode !== null && jo(e, e.memoizedProps, n.memoizedProps)
            }
            break;
        case 27:
            ot(t, e),
            ut(e),
            a & 512 && (Qe || n === null || kt(n, n.return)),
            n !== null && a & 4 && jo(e, e.memoizedProps, n.memoizedProps);
            break;
        case 5:
            if (ot(t, e),
            ut(e),
            a & 512 && (Qe || n === null || kt(n, n.return)),
            e.flags & 32) {
                s = e.stateNode;
                try {
                    da(s, "")
                } catch ($) {
                    Te(e, e.return, $)
                }
            }
            a & 4 && e.stateNode != null && (s = e.memoizedProps,
            jo(e, s, n !== null ? n.memoizedProps : s)),
            a & 1024 && (Co = !0);
            break;
        case 6:
            if (ot(t, e),
            ut(e),
            a & 4) {
                if (e.stateNode === null)
                    throw Error(u(162));
                a = e.memoizedProps,
                n = e.stateNode;
                try {
                    n.nodeValue = a
                } catch ($) {
                    Te(e, e.return, $)
                }
            }
            break;
        case 3:
            if (ms = null,
            s = Dt,
            Dt = ds(t.containerInfo),
            ot(t, e),
            Dt = s,
            ut(e),
            a & 4 && n !== null && n.memoizedState.isDehydrated)
                try {
                    Va(t.containerInfo)
                } catch ($) {
                    Te(e, e.return, $)
                }
            Co && (Co = !1,
            Qd(e));
            break;
        case 4:
            a = Dt,
            Dt = ds(e.stateNode.containerInfo),
            ot(t, e),
            ut(e),
            Dt = a;
            break;
        case 12:
            ot(t, e),
            ut(e);
            break;
        case 31:
            ot(t, e),
            ut(e),
            a & 4 && (a = e.updateQueue,
            a !== null && (e.updateQueue = null,
            Ii(e, a)));
            break;
        case 13:
            ot(t, e),
            ut(e),
            e.child.flags & 8192 && e.memoizedState !== null != (n !== null && n.memoizedState !== null) && (es = dt()),
            a & 4 && (a = e.updateQueue,
            a !== null && (e.updateQueue = null,
            Ii(e, a)));
            break;
        case 22:
            s = e.memoizedState !== null;
            var E = n !== null && n.memoizedState !== null
              , R = on
              , q = Qe;
            if (on = R || s,
            Qe = q || E,
            ot(t, e),
            Qe = q,
            on = R,
            ut(e),
            a & 8192)
                e: for (t = e.stateNode,
                t._visibility = s ? t._visibility & -2 : t._visibility | 1,
                s && (n === null || E || on || Qe || la(e)),
                n = null,
                t = e; ; ) {
                    if (t.tag === 5 || t.tag === 26) {
                        if (n === null) {
                            E = n = t;
                            try {
                                if (c = E.stateNode,
                                s)
                                    g = c.style,
                                    typeof g.setProperty == "function" ? g.setProperty("display", "none", "important") : g.display = "none";
                                else {
                                    v = E.stateNode;
                                    var G = E.memoizedProps.style
                                      , L = G != null && G.hasOwnProperty("display") ? G.display : null;
                                    v.style.display = L == null || typeof L == "boolean" ? "" : ("" + L).trim()
                                }
                            } catch ($) {
                                Te(E, E.return, $)
                            }
                        }
                    } else if (t.tag === 6) {
                        if (n === null) {
                            E = t;
                            try {
                                E.stateNode.nodeValue = s ? "" : E.memoizedProps
                            } catch ($) {
                                Te(E, E.return, $)
                            }
                        }
                    } else if (t.tag === 18) {
                        if (n === null) {
                            E = t;
                            try {
                                var D = E.stateNode;
                                s ? Mh(D, !0) : Mh(E.stateNode, !1)
                            } catch ($) {
                                Te(E, E.return, $)
                            }
                        }
                    } else if ((t.tag !== 22 && t.tag !== 23 || t.memoizedState === null || t === e) && t.child !== null) {
                        t.child.return = t,
                        t = t.child;
                        continue
                    }
                    if (t === e)
                        break e;
                    for (; t.sibling === null; ) {
                        if (t.return === null || t.return === e)
                            break e;
                        n === t && (n = null),
                        t = t.return
                    }
                    n === t && (n = null),
                    t.sibling.return = t.return,
                    t = t.sibling
                }
            a & 4 && (a = e.updateQueue,
            a !== null && (n = a.retryQueue,
            n !== null && (a.retryQueue = null,
            Ii(e, n))));
            break;
        case 19:
            ot(t, e),
            ut(e),
            a & 4 && (a = e.updateQueue,
            a !== null && (e.updateQueue = null,
            Ii(e, a)));
            break;
        case 30:
            break;
        case 21:
            break;
        default:
            ot(t, e),
            ut(e)
        }
    }
    function ut(e) {
        var t = e.flags;
        if (t & 2) {
            try {
                for (var n, a = e.return; a !== null; ) {
                    if (zd(a)) {
                        n = a;
                        break
                    }
                    a = a.return
                }
                if (n == null)
                    throw Error(u(160));
                switch (n.tag) {
                case 27:
                    var s = n.stateNode
                      , c = No(e);
                    Wi(e, c, s);
                    break;
                case 5:
                    var g = n.stateNode;
                    n.flags & 32 && (da(g, ""),
                    n.flags &= -33);
                    var v = No(e);
                    Wi(e, v, g);
                    break;
                case 3:
                case 4:
                    var E = n.stateNode.containerInfo
                      , R = No(e);
                    Eo(e, R, E);
                    break;
                default:
                    throw Error(u(161))
                }
            } catch (q) {
                Te(e, e.return, q)
            }
            e.flags &= -3
        }
        t & 4096 && (e.flags &= -4097)
    }
    function Qd(e) {
        if (e.subtreeFlags & 1024)
            for (e = e.child; e !== null; ) {
                var t = e;
                Qd(t),
                t.tag === 5 && t.flags & 1024 && t.stateNode.reset(),
                e = e.sibling
            }
    }
    function cn(e, t) {
        if (t.subtreeFlags & 8772)
            for (t = t.child; t !== null; )
                Hd(e, t.alternate, t),
                t = t.sibling
    }
    function la(e) {
        for (e = e.child; e !== null; ) {
            var t = e;
            switch (t.tag) {
            case 0:
            case 11:
            case 14:
            case 15:
                Tn(4, t, t.return),
                la(t);
                break;
            case 1:
                kt(t, t.return);
                var n = t.stateNode;
                typeof n.componentWillUnmount == "function" && Md(t, t.return, n),
                la(t);
                break;
            case 27:
                Hl(t.stateNode);
            case 26:
            case 5:
                kt(t, t.return),
                la(t);
                break;
            case 22:
                t.memoizedState === null && la(t);
                break;
            case 30:
                la(t);
                break;
            default:
                la(t)
            }
            e = e.sibling
        }
    }
    function fn(e, t, n) {
        for (n = n && (t.subtreeFlags & 8772) !== 0,
        t = t.child; t !== null; ) {
            var a = t.alternate
              , s = e
              , c = t
              , g = c.flags;
            switch (c.tag) {
            case 0:
            case 11:
            case 15:
                fn(s, c, n),
                Tl(4, c);
                break;
            case 1:
                if (fn(s, c, n),
                a = c,
                s = a.stateNode,
                typeof s.componentDidMount == "function")
                    try {
                        s.componentDidMount()
                    } catch (R) {
                        Te(a, a.return, R)
                    }
                if (a = c,
                s = a.updateQueue,
                s !== null) {
                    var v = a.stateNode;
                    try {
                        var E = s.shared.hiddenCallbacks;
                        if (E !== null)
                            for (s.shared.hiddenCallbacks = null,
                            s = 0; s < E.length; s++)
                                wf(E[s], v)
                    } catch (R) {
                        Te(a, a.return, R)
                    }
                }
                n && g & 64 && Ld(c),
                Al(c, c.return);
                break;
            case 27:
                Ud(c);
            case 26:
            case 5:
                fn(s, c, n),
                n && a === null && g & 4 && Dd(c),
                Al(c, c.return);
                break;
            case 12:
                fn(s, c, n);
                break;
            case 31:
                fn(s, c, n),
                n && g & 4 && Gd(s, c);
                break;
            case 13:
                fn(s, c, n),
                n && g & 4 && Yd(s, c);
                break;
            case 22:
                c.memoizedState === null && fn(s, c, n),
                Al(c, c.return);
                break;
            case 30:
                break;
            default:
                fn(s, c, n)
            }
            t = t.sibling
        }
    }
    function _o(e, t) {
        var n = null;
        e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool),
        e = null,
        t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool),
        e !== n && (e != null && e.refCount++,
        n != null && gl(n))
    }
    function To(e, t) {
        e = null,
        t.alternate !== null && (e = t.alternate.memoizedState.cache),
        t = t.memoizedState.cache,
        t !== e && (t.refCount++,
        e != null && gl(e))
    }
    function zt(e, t, n, a) {
        if (t.subtreeFlags & 10256)
            for (t = t.child; t !== null; )
                Xd(e, t, n, a),
                t = t.sibling
    }
    function Xd(e, t, n, a) {
        var s = t.flags;
        switch (t.tag) {
        case 0:
        case 11:
        case 15:
            zt(e, t, n, a),
            s & 2048 && Tl(9, t);
            break;
        case 1:
            zt(e, t, n, a);
            break;
        case 3:
            zt(e, t, n, a),
            s & 2048 && (e = null,
            t.alternate !== null && (e = t.alternate.memoizedState.cache),
            t = t.memoizedState.cache,
            t !== e && (t.refCount++,
            e != null && gl(e)));
            break;
        case 12:
            if (s & 2048) {
                zt(e, t, n, a),
                e = t.stateNode;
                try {
                    var c = t.memoizedProps
                      , g = c.id
                      , v = c.onPostCommit;
                    typeof v == "function" && v(g, t.alternate === null ? "mount" : "update", e.passiveEffectDuration, -0)
                } catch (E) {
                    Te(t, t.return, E)
                }
            } else
                zt(e, t, n, a);
            break;
        case 31:
            zt(e, t, n, a);
            break;
        case 13:
            zt(e, t, n, a);
            break;
        case 23:
            break;
        case 22:
            c = t.stateNode,
            g = t.alternate,
            t.memoizedState !== null ? c._visibility & 2 ? zt(e, t, n, a) : Ol(e, t) : c._visibility & 2 ? zt(e, t, n, a) : (c._visibility |= 2,
            La(e, t, n, a, (t.subtreeFlags & 10256) !== 0 || !1)),
            s & 2048 && _o(g, t);
            break;
        case 24:
            zt(e, t, n, a),
            s & 2048 && To(t.alternate, t);
            break;
        default:
            zt(e, t, n, a)
        }
    }
    function La(e, t, n, a, s) {
        for (s = s && ((t.subtreeFlags & 10256) !== 0 || !1),
        t = t.child; t !== null; ) {
            var c = e
              , g = t
              , v = n
              , E = a
              , R = g.flags;
            switch (g.tag) {
            case 0:
            case 11:
            case 15:
                La(c, g, v, E, s),
                Tl(8, g);
                break;
            case 23:
                break;
            case 22:
                var q = g.stateNode;
                g.memoizedState !== null ? q._visibility & 2 ? La(c, g, v, E, s) : Ol(c, g) : (q._visibility |= 2,
                La(c, g, v, E, s)),
                s && R & 2048 && _o(g.alternate, g);
                break;
            case 24:
                La(c, g, v, E, s),
                s && R & 2048 && To(g.alternate, g);
                break;
            default:
                La(c, g, v, E, s)
            }
            t = t.sibling
        }
    }
    function Ol(e, t) {
        if (t.subtreeFlags & 10256)
            for (t = t.child; t !== null; ) {
                var n = e
                  , a = t
                  , s = a.flags;
                switch (a.tag) {
                case 22:
                    Ol(n, a),
                    s & 2048 && _o(a.alternate, a);
                    break;
                case 24:
                    Ol(n, a),
                    s & 2048 && To(a.alternate, a);
                    break;
                default:
                    Ol(n, a)
                }
                t = t.sibling
            }
    }
    var Rl = 8192;
    function Ma(e, t, n) {
        if (e.subtreeFlags & Rl)
            for (e = e.child; e !== null; )
                Zd(e, t, n),
                e = e.sibling
    }
    function Zd(e, t, n) {
        switch (e.tag) {
        case 26:
            Ma(e, t, n),
            e.flags & Rl && e.memoizedState !== null && Lx(n, Dt, e.memoizedState, e.memoizedProps);
            break;
        case 5:
            Ma(e, t, n);
            break;
        case 3:
        case 4:
            var a = Dt;
            Dt = ds(e.stateNode.containerInfo),
            Ma(e, t, n),
            Dt = a;
            break;
        case 22:
            e.memoizedState === null && (a = e.alternate,
            a !== null && a.memoizedState !== null ? (a = Rl,
            Rl = 16777216,
            Ma(e, t, n),
            Rl = a) : Ma(e, t, n));
            break;
        default:
            Ma(e, t, n)
        }
    }
    function Kd(e) {
        var t = e.alternate;
        if (t !== null && (e = t.child,
        e !== null)) {
            t.child = null;
            do
                t = e.sibling,
                e.sibling = null,
                e = t;
            while (e !== null)
        }
    }
    function Ll(e) {
        var t = e.deletions;
        if ((e.flags & 16) !== 0) {
            if (t !== null)
                for (var n = 0; n < t.length; n++) {
                    var a = t[n];
                    Fe = a,
                    Jd(a, e)
                }
            Kd(e)
        }
        if (e.subtreeFlags & 10256)
            for (e = e.child; e !== null; )
                Fd(e),
                e = e.sibling
    }
    function Fd(e) {
        switch (e.tag) {
        case 0:
        case 11:
        case 15:
            Ll(e),
            e.flags & 2048 && Tn(9, e, e.return);
            break;
        case 3:
            Ll(e);
            break;
        case 12:
            Ll(e);
            break;
        case 22:
            var t = e.stateNode;
            e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3,
            Pi(e)) : Ll(e);
            break;
        default:
            Ll(e)
        }
    }
    function Pi(e) {
        var t = e.deletions;
        if ((e.flags & 16) !== 0) {
            if (t !== null)
                for (var n = 0; n < t.length; n++) {
                    var a = t[n];
                    Fe = a,
                    Jd(a, e)
                }
            Kd(e)
        }
        for (e = e.child; e !== null; ) {
            switch (t = e,
            t.tag) {
            case 0:
            case 11:
            case 15:
                Tn(8, t, t.return),
                Pi(t);
                break;
            case 22:
                n = t.stateNode,
                n._visibility & 2 && (n._visibility &= -3,
                Pi(t));
                break;
            default:
                Pi(t)
            }
            e = e.sibling
        }
    }
    function Jd(e, t) {
        for (; Fe !== null; ) {
            var n = Fe;
            switch (n.tag) {
            case 0:
            case 11:
            case 15:
                Tn(8, n, t);
                break;
            case 23:
            case 22:
                if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
                    var a = n.memoizedState.cachePool.pool;
                    a != null && a.refCount++
                }
                break;
            case 24:
                gl(n.memoizedState.cache)
            }
            if (a = n.child,
            a !== null)
                a.return = n,
                Fe = a;
            else
                e: for (n = e; Fe !== null; ) {
                    a = Fe;
                    var s = a.sibling
                      , c = a.return;
                    if (Bd(a),
                    a === n) {
                        Fe = null;
                        break e
                    }
                    if (s !== null) {
                        s.return = c,
                        Fe = s;
                        break e
                    }
                    Fe = c
                }
        }
    }
    var K0 = {
        getCacheForType: function(e) {
            var t = Ie(Ge)
              , n = t.data.get(e);
            return n === void 0 && (n = e(),
            t.data.set(e, n)),
            n
        },
        cacheSignal: function() {
            return Ie(Ge).controller.signal
        }
    }
      , F0 = typeof WeakMap == "function" ? WeakMap : Map
      , je = 0
      , Le = null
      , he = null
      , pe = 0
      , _e = 0
      , vt = null
      , An = !1
      , Da = !1
      , Ao = !1
      , dn = 0
      , qe = 0
      , On = 0
      , ia = 0
      , Oo = 0
      , bt = 0
      , za = 0
      , Ml = null
      , ct = null
      , Ro = !1
      , es = 0
      , $d = 0
      , ts = 1 / 0
      , ns = null
      , Rn = null
      , Xe = 0
      , Ln = null
      , Ua = null
      , hn = 0
      , Lo = 0
      , Mo = null
      , Wd = null
      , Dl = 0
      , Do = null;
    function wt() {
        return (je & 2) !== 0 && pe !== 0 ? pe & -pe : z.T !== null ? ko() : dc()
    }
    function Id() {
        if (bt === 0)
            if ((pe & 536870912) === 0 || ve) {
                var e = ci;
                ci <<= 1,
                (ci & 3932160) === 0 && (ci = 262144),
                bt = e
            } else
                bt = 536870912;
        return e = xt.current,
        e !== null && (e.flags |= 32),
        bt
    }
    function ft(e, t, n) {
        (e === Le && (_e === 2 || _e === 9) || e.cancelPendingCommit !== null) && (qa(e, 0),
        Mn(e, pe, bt, !1)),
        tl(e, n),
        ((je & 2) === 0 || e !== Le) && (e === Le && ((je & 2) === 0 && (ia |= n),
        qe === 4 && Mn(e, pe, bt, !1)),
        Gt(e))
    }
    function Pd(e, t, n) {
        if ((je & 6) !== 0)
            throw Error(u(327));
        var a = !n && (t & 127) === 0 && (t & e.expiredLanes) === 0 || el(e, t)
          , s = a ? W0(e, t) : Uo(e, t, !0)
          , c = a;
        do {
            if (s === 0) {
                Da && !a && Mn(e, t, 0, !1);
                break
            } else {
                if (n = e.current.alternate,
                c && !J0(n)) {
                    s = Uo(e, t, !1),
                    c = !1;
                    continue
                }
                if (s === 2) {
                    if (c = t,
                    e.errorRecoveryDisabledLanes & c)
                        var g = 0;
                    else
                        g = e.pendingLanes & -536870913,
                        g = g !== 0 ? g : g & 536870912 ? 536870912 : 0;
                    if (g !== 0) {
                        t = g;
                        e: {
                            var v = e;
                            s = Ml;
                            var E = v.current.memoizedState.isDehydrated;
                            if (E && (qa(v, g).flags |= 256),
                            g = Uo(v, g, !1),
                            g !== 2) {
                                if (Ao && !E) {
                                    v.errorRecoveryDisabledLanes |= c,
                                    ia |= c,
                                    s = 4;
                                    break e
                                }
                                c = ct,
                                ct = s,
                                c !== null && (ct === null ? ct = c : ct.push.apply(ct, c))
                            }
                            s = g
                        }
                        if (c = !1,
                        s !== 2)
                            continue
                    }
                }
                if (s === 1) {
                    qa(e, 0),
                    Mn(e, t, 0, !0);
                    break
                }
                e: {
                    switch (a = e,
                    c = s,
                    c) {
                    case 0:
                    case 1:
                        throw Error(u(345));
                    case 4:
                        if ((t & 4194048) !== t)
                            break;
                    case 6:
                        Mn(a, t, bt, !An);
                        break e;
                    case 2:
                        ct = null;
                        break;
                    case 3:
                    case 5:
                        break;
                    default:
                        throw Error(u(329))
                    }
                    if ((t & 62914560) === t && (s = es + 300 - dt(),
                    10 < s)) {
                        if (Mn(a, t, bt, !An),
                        di(a, 0, !0) !== 0)
                            break e;
                        hn = t,
                        a.timeoutHandle = Oh(eh.bind(null, a, n, ct, ns, Ro, t, bt, ia, za, An, c, "Throttled", -0, 0), s);
                        break e
                    }
                    eh(a, n, ct, ns, Ro, t, bt, ia, za, An, c, null, -0, 0)
                }
            }
            break
        } while (!0);
        Gt(e)
    }
    function eh(e, t, n, a, s, c, g, v, E, R, q, G, L, D) {
        if (e.timeoutHandle = -1,
        G = t.subtreeFlags,
        G & 8192 || (G & 16785408) === 16785408) {
            G = {
                stylesheets: null,
                count: 0,
                imgCount: 0,
                imgBytes: 0,
                suspenseyImages: [],
                waitingForImages: !0,
                waitingForViewTransition: !1,
                unsuspend: Wt
            },
            Zd(t, c, G);
            var $ = (c & 62914560) === c ? es - dt() : (c & 4194048) === c ? $d - dt() : 0;
            if ($ = Mx(G, $),
            $ !== null) {
                hn = c,
                e.cancelPendingCommit = $(oh.bind(null, e, t, c, n, a, s, g, v, E, q, G, null, L, D)),
                Mn(e, c, g, !R);
                return
            }
        }
        oh(e, t, c, n, a, s, g, v, E)
    }
    function J0(e) {
        for (var t = e; ; ) {
            var n = t.tag;
            if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue,
            n !== null && (n = n.stores,
            n !== null)))
                for (var a = 0; a < n.length; a++) {
                    var s = n[a]
                      , c = s.getSnapshot;
                    s = s.value;
                    try {
                        if (!gt(c(), s))
                            return !1
                    } catch {
                        return !1
                    }
                }
            if (n = t.child,
            t.subtreeFlags & 16384 && n !== null)
                n.return = t,
                t = n;
            else {
                if (t === e)
                    break;
                for (; t.sibling === null; ) {
                    if (t.return === null || t.return === e)
                        return !0;
                    t = t.return
                }
                t.sibling.return = t.return,
                t = t.sibling
            }
        }
        return !0
    }
    function Mn(e, t, n, a) {
        t &= ~Oo,
        t &= ~ia,
        e.suspendedLanes |= t,
        e.pingedLanes &= ~t,
        a && (e.warmLanes |= t),
        a = e.expirationTimes;
        for (var s = t; 0 < s; ) {
            var c = 31 - mt(s)
              , g = 1 << c;
            a[c] = -1,
            s &= ~g
        }
        n !== 0 && uc(e, n, t)
    }
    function as() {
        return (je & 6) === 0 ? (zl(0),
        !1) : !0
    }
    function zo() {
        if (he !== null) {
            if (_e === 0)
                var e = he.return;
            else
                e = he,
                tn = $n = null,
                $r(e),
                _a = null,
                xl = 0,
                e = he;
            for (; e !== null; )
                Rd(e.alternate, e),
                e = e.return;
            he = null
        }
    }
    function qa(e, t) {
        var n = e.timeoutHandle;
        n !== -1 && (e.timeoutHandle = -1,
        gx(n)),
        n = e.cancelPendingCommit,
        n !== null && (e.cancelPendingCommit = null,
        n()),
        hn = 0,
        zo(),
        Le = e,
        he = n = Pt(e.current, null),
        pe = t,
        _e = 0,
        vt = null,
        An = !1,
        Da = el(e, t),
        Ao = !1,
        za = bt = Oo = ia = On = qe = 0,
        ct = Ml = null,
        Ro = !1,
        (t & 8) !== 0 && (t |= t & 32);
        var a = e.entangledLanes;
        if (a !== 0)
            for (e = e.entanglements,
            a &= t; 0 < a; ) {
                var s = 31 - mt(a)
                  , c = 1 << s;
                t |= e[s],
                a &= ~c
            }
        return dn = t,
        Ni(),
        n
    }
    function th(e, t) {
        re = null,
        z.H = El,
        t === Ca || t === Li ? (t = xf(),
        _e = 3) : t === Hr ? (t = xf(),
        _e = 4) : _e = t === ho ? 8 : t !== null && typeof t == "object" && typeof t.then == "function" ? 6 : 1,
        vt = t,
        he === null && (qe = 1,
        Zi(e, Et(t, e.current)))
    }
    function nh() {
        var e = xt.current;
        return e === null ? !0 : (pe & 4194048) === pe ? At === null : (pe & 62914560) === pe || (pe & 536870912) !== 0 ? e === At : !1
    }
    function ah() {
        var e = z.H;
        return z.H = El,
        e === null ? El : e
    }
    function lh() {
        var e = z.A;
        return z.A = K0,
        e
    }
    function ls() {
        qe = 4,
        An || (pe & 4194048) !== pe && xt.current !== null || (Da = !0),
        (On & 134217727) === 0 && (ia & 134217727) === 0 || Le === null || Mn(Le, pe, bt, !1)
    }
    function Uo(e, t, n) {
        var a = je;
        je |= 2;
        var s = ah()
          , c = lh();
        (Le !== e || pe !== t) && (ns = null,
        qa(e, t)),
        t = !1;
        var g = qe;
        e: do
            try {
                if (_e !== 0 && he !== null) {
                    var v = he
                      , E = vt;
                    switch (_e) {
                    case 8:
                        zo(),
                        g = 6;
                        break e;
                    case 3:
                    case 2:
                    case 9:
                    case 6:
                        xt.current === null && (t = !0);
                        var R = _e;
                        if (_e = 0,
                        vt = null,
                        Ha(e, v, E, R),
                        n && Da) {
                            g = 0;
                            break e
                        }
                        break;
                    default:
                        R = _e,
                        _e = 0,
                        vt = null,
                        Ha(e, v, E, R)
                    }
                }
                $0(),
                g = qe;
                break
            } catch (q) {
                th(e, q)
            }
        while (!0);
        return t && e.shellSuspendCounter++,
        tn = $n = null,
        je = a,
        z.H = s,
        z.A = c,
        he === null && (Le = null,
        pe = 0,
        Ni()),
        g
    }
    function $0() {
        for (; he !== null; )
            ih(he)
    }
    function W0(e, t) {
        var n = je;
        je |= 2;
        var a = ah()
          , s = lh();
        Le !== e || pe !== t ? (ns = null,
        ts = dt() + 500,
        qa(e, t)) : Da = el(e, t);
        e: do
            try {
                if (_e !== 0 && he !== null) {
                    t = he;
                    var c = vt;
                    t: switch (_e) {
                    case 1:
                        _e = 0,
                        vt = null,
                        Ha(e, t, c, 1);
                        break;
                    case 2:
                    case 9:
                        if (gf(c)) {
                            _e = 0,
                            vt = null,
                            sh(t);
                            break
                        }
                        t = function() {
                            _e !== 2 && _e !== 9 || Le !== e || (_e = 7),
                            Gt(e)
                        }
                        ,
                        c.then(t, t);
                        break e;
                    case 3:
                        _e = 7;
                        break e;
                    case 4:
                        _e = 5;
                        break e;
                    case 7:
                        gf(c) ? (_e = 0,
                        vt = null,
                        sh(t)) : (_e = 0,
                        vt = null,
                        Ha(e, t, c, 7));
                        break;
                    case 5:
                        var g = null;
                        switch (he.tag) {
                        case 26:
                            g = he.memoizedState;
                        case 5:
                        case 27:
                            var v = he;
                            if (g ? Xh(g) : v.stateNode.complete) {
                                _e = 0,
                                vt = null;
                                var E = v.sibling;
                                if (E !== null)
                                    he = E;
                                else {
                                    var R = v.return;
                                    R !== null ? (he = R,
                                    is(R)) : he = null
                                }
                                break t
                            }
                        }
                        _e = 0,
                        vt = null,
                        Ha(e, t, c, 5);
                        break;
                    case 6:
                        _e = 0,
                        vt = null,
                        Ha(e, t, c, 6);
                        break;
                    case 8:
                        zo(),
                        qe = 6;
                        break e;
                    default:
                        throw Error(u(462))
                    }
                }
                I0();
                break
            } catch (q) {
                th(e, q)
            }
        while (!0);
        return tn = $n = null,
        z.H = a,
        z.A = s,
        je = n,
        he !== null ? 0 : (Le = null,
        pe = 0,
        Ni(),
        qe)
    }
    function I0() {
        for (; he !== null && !wp(); )
            ih(he)
    }
    function ih(e) {
        var t = Ad(e.alternate, e, dn);
        e.memoizedProps = e.pendingProps,
        t === null ? is(e) : he = t
    }
    function sh(e) {
        var t = e
          , n = t.alternate;
        switch (t.tag) {
        case 15:
        case 0:
            t = jd(n, t, t.pendingProps, t.type, void 0, pe);
            break;
        case 11:
            t = jd(n, t, t.pendingProps, t.type.render, t.ref, pe);
            break;
        case 5:
            $r(t);
        default:
            Rd(n, t),
            t = he = af(t, dn),
            t = Ad(n, t, dn)
        }
        e.memoizedProps = e.pendingProps,
        t === null ? is(e) : he = t
    }
    function Ha(e, t, n, a) {
        tn = $n = null,
        $r(t),
        _a = null,
        xl = 0;
        var s = t.return;
        try {
            if (k0(e, s, t, n, pe)) {
                qe = 1,
                Zi(e, Et(n, e.current)),
                he = null;
                return
            }
        } catch (c) {
            if (s !== null)
                throw he = s,
                c;
            qe = 1,
            Zi(e, Et(n, e.current)),
            he = null;
            return
        }
        t.flags & 32768 ? (ve || a === 1 ? e = !0 : Da || (pe & 536870912) !== 0 ? e = !1 : (An = e = !0,
        (a === 2 || a === 9 || a === 3 || a === 6) && (a = xt.current,
        a !== null && a.tag === 13 && (a.flags |= 16384))),
        rh(t, e)) : is(t)
    }
    function is(e) {
        var t = e;
        do {
            if ((t.flags & 32768) !== 0) {
                rh(t, An);
                return
            }
            e = t.return;
            var n = V0(t.alternate, t, dn);
            if (n !== null) {
                he = n;
                return
            }
            if (t = t.sibling,
            t !== null) {
                he = t;
                return
            }
            he = t = e
        } while (t !== null);
        qe === 0 && (qe = 5)
    }
    function rh(e, t) {
        do {
            var n = Q0(e.alternate, e);
            if (n !== null) {
                n.flags &= 32767,
                he = n;
                return
            }
            if (n = e.return,
            n !== null && (n.flags |= 32768,
            n.subtreeFlags = 0,
            n.deletions = null),
            !t && (e = e.sibling,
            e !== null)) {
                he = e;
                return
            }
            he = e = n
        } while (e !== null);
        qe = 6,
        he = null
    }
    function oh(e, t, n, a, s, c, g, v, E) {
        e.cancelPendingCommit = null;
        do
            ss();
        while (Xe !== 0);
        if ((je & 6) !== 0)
            throw Error(u(327));
        if (t !== null) {
            if (t === e.current)
                throw Error(u(177));
            if (c = t.lanes | t.childLanes,
            c |= jr,
            Rp(e, n, c, g, v, E),
            e === Le && (he = Le = null,
            pe = 0),
            Ua = t,
            Ln = e,
            hn = n,
            Lo = c,
            Mo = s,
            Wd = a,
            (t.subtreeFlags & 10256) !== 0 || (t.flags & 10256) !== 0 ? (e.callbackNode = null,
            e.callbackPriority = 0,
            nx(oi, function() {
                return hh(),
                null
            })) : (e.callbackNode = null,
            e.callbackPriority = 0),
            a = (t.flags & 13878) !== 0,
            (t.subtreeFlags & 13878) !== 0 || a) {
                a = z.T,
                z.T = null,
                s = Q.p,
                Q.p = 2,
                g = je,
                je |= 4;
                try {
                    X0(e, t, n)
                } finally {
                    je = g,
                    Q.p = s,
                    z.T = a
                }
            }
            Xe = 1,
            uh(),
            ch(),
            fh()
        }
    }
    function uh() {
        if (Xe === 1) {
            Xe = 0;
            var e = Ln
              , t = Ua
              , n = (t.flags & 13878) !== 0;
            if ((t.subtreeFlags & 13878) !== 0 || n) {
                n = z.T,
                z.T = null;
                var a = Q.p;
                Q.p = 2;
                var s = je;
                je |= 4;
                try {
                    Vd(t, e);
                    var c = Fo
                      , g = Fc(e.containerInfo)
                      , v = c.focusedElem
                      , E = c.selectionRange;
                    if (g !== v && v && v.ownerDocument && Kc(v.ownerDocument.documentElement, v)) {
                        if (E !== null && yr(v)) {
                            var R = E.start
                              , q = E.end;
                            if (q === void 0 && (q = R),
                            "selectionStart"in v)
                                v.selectionStart = R,
                                v.selectionEnd = Math.min(q, v.value.length);
                            else {
                                var G = v.ownerDocument || document
                                  , L = G && G.defaultView || window;
                                if (L.getSelection) {
                                    var D = L.getSelection()
                                      , $ = v.textContent.length
                                      , ae = Math.min(E.start, $)
                                      , Re = E.end === void 0 ? ae : Math.min(E.end, $);
                                    !D.extend && ae > Re && (g = Re,
                                    Re = ae,
                                    ae = g);
                                    var A = Zc(v, ae)
                                      , _ = Zc(v, Re);
                                    if (A && _ && (D.rangeCount !== 1 || D.anchorNode !== A.node || D.anchorOffset !== A.offset || D.focusNode !== _.node || D.focusOffset !== _.offset)) {
                                        var O = G.createRange();
                                        O.setStart(A.node, A.offset),
                                        D.removeAllRanges(),
                                        ae > Re ? (D.addRange(O),
                                        D.extend(_.node, _.offset)) : (O.setEnd(_.node, _.offset),
                                        D.addRange(O))
                                    }
                                }
                            }
                        }
                        for (G = [],
                        D = v; D = D.parentNode; )
                            D.nodeType === 1 && G.push({
                                element: D,
                                left: D.scrollLeft,
                                top: D.scrollTop
                            });
                        for (typeof v.focus == "function" && v.focus(),
                        v = 0; v < G.length; v++) {
                            var B = G[v];
                            B.element.scrollLeft = B.left,
                            B.element.scrollTop = B.top
                        }
                    }
                    ys = !!Ko,
                    Fo = Ko = null
                } finally {
                    je = s,
                    Q.p = a,
                    z.T = n
                }
            }
            e.current = t,
            Xe = 2
        }
    }
    function ch() {
        if (Xe === 2) {
            Xe = 0;
            var e = Ln
              , t = Ua
              , n = (t.flags & 8772) !== 0;
            if ((t.subtreeFlags & 8772) !== 0 || n) {
                n = z.T,
                z.T = null;
                var a = Q.p;
                Q.p = 2;
                var s = je;
                je |= 4;
                try {
                    Hd(e, t.alternate, t)
                } finally {
                    je = s,
                    Q.p = a,
                    z.T = n
                }
            }
            Xe = 3
        }
    }
    function fh() {
        if (Xe === 4 || Xe === 3) {
            Xe = 0,
            Sp();
            var e = Ln
              , t = Ua
              , n = hn
              , a = Wd;
            (t.subtreeFlags & 10256) !== 0 || (t.flags & 10256) !== 0 ? Xe = 5 : (Xe = 0,
            Ua = Ln = null,
            dh(e, e.pendingLanes));
            var s = e.pendingLanes;
            if (s === 0 && (Rn = null),
            Ps(n),
            t = t.stateNode,
            ht && typeof ht.onCommitFiberRoot == "function")
                try {
                    ht.onCommitFiberRoot(Pa, t, void 0, (t.current.flags & 128) === 128)
                } catch {}
            if (a !== null) {
                t = z.T,
                s = Q.p,
                Q.p = 2,
                z.T = null;
                try {
                    for (var c = e.onRecoverableError, g = 0; g < a.length; g++) {
                        var v = a[g];
                        c(v.value, {
                            componentStack: v.stack
                        })
                    }
                } finally {
                    z.T = t,
                    Q.p = s
                }
            }
            (hn & 3) !== 0 && ss(),
            Gt(e),
            s = e.pendingLanes,
            (n & 261930) !== 0 && (s & 42) !== 0 ? e === Do ? Dl++ : (Dl = 0,
            Do = e) : Dl = 0,
            zl(0)
        }
    }
    function dh(e, t) {
        (e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache,
        t != null && (e.pooledCache = null,
        gl(t)))
    }
    function ss() {
        return uh(),
        ch(),
        fh(),
        hh()
    }
    function hh() {
        if (Xe !== 5)
            return !1;
        var e = Ln
          , t = Lo;
        Lo = 0;
        var n = Ps(hn)
          , a = z.T
          , s = Q.p;
        try {
            Q.p = 32 > n ? 32 : n,
            z.T = null,
            n = Mo,
            Mo = null;
            var c = Ln
              , g = hn;
            if (Xe = 0,
            Ua = Ln = null,
            hn = 0,
            (je & 6) !== 0)
                throw Error(u(331));
            var v = je;
            if (je |= 4,
            Fd(c.current),
            Xd(c, c.current, g, n),
            je = v,
            zl(0, !1),
            ht && typeof ht.onPostCommitFiberRoot == "function")
                try {
                    ht.onPostCommitFiberRoot(Pa, c)
                } catch {}
            return !0
        } finally {
            Q.p = s,
            z.T = a,
            dh(e, t)
        }
    }
    function mh(e, t, n) {
        t = Et(n, t),
        t = fo(e.stateNode, t, 2),
        e = En(e, t, 2),
        e !== null && (tl(e, 2),
        Gt(e))
    }
    function Te(e, t, n) {
        if (e.tag === 3)
            mh(e, e, n);
        else
            for (; t !== null; ) {
                if (t.tag === 3) {
                    mh(t, e, n);
                    break
                } else if (t.tag === 1) {
                    var a = t.stateNode;
                    if (typeof t.type.getDerivedStateFromError == "function" || typeof a.componentDidCatch == "function" && (Rn === null || !Rn.has(a))) {
                        e = Et(n, e),
                        n = gd(2),
                        a = En(t, n, 2),
                        a !== null && (pd(n, a, t, e),
                        tl(a, 2),
                        Gt(a));
                        break
                    }
                }
                t = t.return
            }
    }
    function qo(e, t, n) {
        var a = e.pingCache;
        if (a === null) {
            a = e.pingCache = new F0;
            var s = new Set;
            a.set(t, s)
        } else
            s = a.get(t),
            s === void 0 && (s = new Set,
            a.set(t, s));
        s.has(n) || (Ao = !0,
        s.add(n),
        e = P0.bind(null, e, t, n),
        t.then(e, e))
    }
    function P0(e, t, n) {
        var a = e.pingCache;
        a !== null && a.delete(t),
        e.pingedLanes |= e.suspendedLanes & n,
        e.warmLanes &= ~n,
        Le === e && (pe & n) === n && (qe === 4 || qe === 3 && (pe & 62914560) === pe && 300 > dt() - es ? (je & 2) === 0 && qa(e, 0) : Oo |= n,
        za === pe && (za = 0)),
        Gt(e)
    }
    function gh(e, t) {
        t === 0 && (t = oc()),
        e = Kn(e, t),
        e !== null && (tl(e, t),
        Gt(e))
    }
    function ex(e) {
        var t = e.memoizedState
          , n = 0;
        t !== null && (n = t.retryLane),
        gh(e, n)
    }
    function tx(e, t) {
        var n = 0;
        switch (e.tag) {
        case 31:
        case 13:
            var a = e.stateNode
              , s = e.memoizedState;
            s !== null && (n = s.retryLane);
            break;
        case 19:
            a = e.stateNode;
            break;
        case 22:
            a = e.stateNode._retryCache;
            break;
        default:
            throw Error(u(314))
        }
        a !== null && a.delete(t),
        gh(e, n)
    }
    function nx(e, t) {
        return Js(e, t)
    }
    var rs = null
      , Ba = null
      , Ho = !1
      , os = !1
      , Bo = !1
      , Dn = 0;
    function Gt(e) {
        e !== Ba && e.next === null && (Ba === null ? rs = Ba = e : Ba = Ba.next = e),
        os = !0,
        Ho || (Ho = !0,
        lx())
    }
    function zl(e, t) {
        if (!Bo && os) {
            Bo = !0;
            do
                for (var n = !1, a = rs; a !== null; ) {
                    if (e !== 0) {
                        var s = a.pendingLanes;
                        if (s === 0)
                            var c = 0;
                        else {
                            var g = a.suspendedLanes
                              , v = a.pingedLanes;
                            c = (1 << 31 - mt(42 | e) + 1) - 1,
                            c &= s & ~(g & ~v),
                            c = c & 201326741 ? c & 201326741 | 1 : c ? c | 2 : 0
                        }
                        c !== 0 && (n = !0,
                        vh(a, c))
                    } else
                        c = pe,
                        c = di(a, a === Le ? c : 0, a.cancelPendingCommit !== null || a.timeoutHandle !== -1),
                        (c & 3) === 0 || el(a, c) || (n = !0,
                        vh(a, c));
                    a = a.next
                }
            while (n);
            Bo = !1
        }
    }
    function ax() {
        ph()
    }
    function ph() {
        os = Ho = !1;
        var e = 0;
        Dn !== 0 && mx() && (e = Dn);
        for (var t = dt(), n = null, a = rs; a !== null; ) {
            var s = a.next
              , c = xh(a, t);
            c === 0 ? (a.next = null,
            n === null ? rs = s : n.next = s,
            s === null && (Ba = n)) : (n = a,
            (e !== 0 || (c & 3) !== 0) && (os = !0)),
            a = s
        }
        Xe !== 0 && Xe !== 5 || zl(e),
        Dn !== 0 && (Dn = 0)
    }
    function xh(e, t) {
        for (var n = e.suspendedLanes, a = e.pingedLanes, s = e.expirationTimes, c = e.pendingLanes & -62914561; 0 < c; ) {
            var g = 31 - mt(c)
              , v = 1 << g
              , E = s[g];
            E === -1 ? ((v & n) === 0 || (v & a) !== 0) && (s[g] = Op(v, t)) : E <= t && (e.expiredLanes |= v),
            c &= ~v
        }
        if (t = Le,
        n = pe,
        n = di(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1),
        a = e.callbackNode,
        n === 0 || e === t && (_e === 2 || _e === 9) || e.cancelPendingCommit !== null)
            return a !== null && a !== null && $s(a),
            e.callbackNode = null,
            e.callbackPriority = 0;
        if ((n & 3) === 0 || el(e, n)) {
            if (t = n & -n,
            t === e.callbackPriority)
                return t;
            switch (a !== null && $s(a),
            Ps(n)) {
            case 2:
            case 8:
                n = sc;
                break;
            case 32:
                n = oi;
                break;
            case 268435456:
                n = rc;
                break;
            default:
                n = oi
            }
            return a = yh.bind(null, e),
            n = Js(n, a),
            e.callbackPriority = t,
            e.callbackNode = n,
            t
        }
        return a !== null && a !== null && $s(a),
        e.callbackPriority = 2,
        e.callbackNode = null,
        2
    }
    function yh(e, t) {
        if (Xe !== 0 && Xe !== 5)
            return e.callbackNode = null,
            e.callbackPriority = 0,
            null;
        var n = e.callbackNode;
        if (ss() && e.callbackNode !== n)
            return null;
        var a = pe;
        return a = di(e, e === Le ? a : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1),
        a === 0 ? null : (Pd(e, a, t),
        xh(e, dt()),
        e.callbackNode != null && e.callbackNode === n ? yh.bind(null, e) : null)
    }
    function vh(e, t) {
        if (ss())
            return null;
        Pd(e, t, !0)
    }
    function lx() {
        px(function() {
            (je & 6) !== 0 ? Js(ic, ax) : ph()
        })
    }
    function ko() {
        if (Dn === 0) {
            var e = Na;
            e === 0 && (e = ui,
            ui <<= 1,
            (ui & 261888) === 0 && (ui = 256)),
            Dn = e
        }
        return Dn
    }
    function bh(e) {
        return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : pi("" + e)
    }
    function wh(e, t) {
        var n = t.ownerDocument.createElement("input");
        return n.name = t.name,
        n.value = t.value,
        e.id && n.setAttribute("form", e.id),
        t.parentNode.insertBefore(n, t),
        e = new FormData(e),
        n.parentNode.removeChild(n),
        e
    }
    function ix(e, t, n, a, s) {
        if (t === "submit" && n && n.stateNode === s) {
            var c = bh((s[it] || null).action)
              , g = a.submitter;
            g && (t = (t = g[it] || null) ? bh(t.formAction) : g.getAttribute("formAction"),
            t !== null && (c = t,
            g = null));
            var v = new bi("action","action",null,a,s);
            e.push({
                event: v,
                listeners: [{
                    instance: null,
                    listener: function() {
                        if (a.defaultPrevented) {
                            if (Dn !== 0) {
                                var E = g ? wh(s, g) : new FormData(s);
                                io(n, {
                                    pending: !0,
                                    data: E,
                                    method: s.method,
                                    action: c
                                }, null, E)
                            }
                        } else
                            typeof c == "function" && (v.preventDefault(),
                            E = g ? wh(s, g) : new FormData(s),
                            io(n, {
                                pending: !0,
                                data: E,
                                method: s.method,
                                action: c
                            }, c, E))
                    },
                    currentTarget: s
                }]
            })
        }
    }
    for (var Go = 0; Go < Sr.length; Go++) {
        var Yo = Sr[Go]
          , sx = Yo.toLowerCase()
          , rx = Yo[0].toUpperCase() + Yo.slice(1);
        Mt(sx, "on" + rx)
    }
    Mt(Wc, "onAnimationEnd"),
    Mt(Ic, "onAnimationIteration"),
    Mt(Pc, "onAnimationStart"),
    Mt("dblclick", "onDoubleClick"),
    Mt("focusin", "onFocus"),
    Mt("focusout", "onBlur"),
    Mt(j0, "onTransitionRun"),
    Mt(N0, "onTransitionStart"),
    Mt(E0, "onTransitionCancel"),
    Mt(ef, "onTransitionEnd"),
    ca("onMouseEnter", ["mouseout", "mouseover"]),
    ca("onMouseLeave", ["mouseout", "mouseover"]),
    ca("onPointerEnter", ["pointerout", "pointerover"]),
    ca("onPointerLeave", ["pointerout", "pointerover"]),
    Vn("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")),
    Vn("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")),
    Vn("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]),
    Vn("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")),
    Vn("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")),
    Vn("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
    var Ul = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" ")
      , ox = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(Ul));
    function Sh(e, t) {
        t = (t & 4) !== 0;
        for (var n = 0; n < e.length; n++) {
            var a = e[n]
              , s = a.event;
            a = a.listeners;
            e: {
                var c = void 0;
                if (t)
                    for (var g = a.length - 1; 0 <= g; g--) {
                        var v = a[g]
                          , E = v.instance
                          , R = v.currentTarget;
                        if (v = v.listener,
                        E !== c && s.isPropagationStopped())
                            break e;
                        c = v,
                        s.currentTarget = R;
                        try {
                            c(s)
                        } catch (q) {
                            ji(q)
                        }
                        s.currentTarget = null,
                        c = E
                    }
                else
                    for (g = 0; g < a.length; g++) {
                        if (v = a[g],
                        E = v.instance,
                        R = v.currentTarget,
                        v = v.listener,
                        E !== c && s.isPropagationStopped())
                            break e;
                        c = v,
                        s.currentTarget = R;
                        try {
                            c(s)
                        } catch (q) {
                            ji(q)
                        }
                        s.currentTarget = null,
                        c = E
                    }
            }
        }
    }
    function me(e, t) {
        var n = t[er];
        n === void 0 && (n = t[er] = new Set);
        var a = e + "__bubble";
        n.has(a) || (jh(t, e, 2, !1),
        n.add(a))
    }
    function Vo(e, t, n) {
        var a = 0;
        t && (a |= 4),
        jh(n, e, a, t)
    }
    var us = "_reactListening" + Math.random().toString(36).slice(2);
    function Qo(e) {
        if (!e[us]) {
            e[us] = !0,
            gc.forEach(function(n) {
                n !== "selectionchange" && (ox.has(n) || Vo(n, !1, e),
                Vo(n, !0, e))
            });
            var t = e.nodeType === 9 ? e : e.ownerDocument;
            t === null || t[us] || (t[us] = !0,
            Vo("selectionchange", !1, t))
        }
    }
    function jh(e, t, n, a) {
        switch (Ih(t)) {
        case 2:
            var s = Ux;
            break;
        case 8:
            s = qx;
            break;
        default:
            s = iu
        }
        n = s.bind(null, t, n, e),
        s = void 0,
        !ur || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (s = !0),
        a ? s !== void 0 ? e.addEventListener(t, n, {
            capture: !0,
            passive: s
        }) : e.addEventListener(t, n, !0) : s !== void 0 ? e.addEventListener(t, n, {
            passive: s
        }) : e.addEventListener(t, n, !1)
    }
    function Xo(e, t, n, a, s) {
        var c = a;
        if ((t & 1) === 0 && (t & 2) === 0 && a !== null)
            e: for (; ; ) {
                if (a === null)
                    return;
                var g = a.tag;
                if (g === 3 || g === 4) {
                    var v = a.stateNode.containerInfo;
                    if (v === s)
                        break;
                    if (g === 4)
                        for (g = a.return; g !== null; ) {
                            var E = g.tag;
                            if ((E === 3 || E === 4) && g.stateNode.containerInfo === s)
                                return;
                            g = g.return
                        }
                    for (; v !== null; ) {
                        if (g = ra(v),
                        g === null)
                            return;
                        if (E = g.tag,
                        E === 5 || E === 6 || E === 26 || E === 27) {
                            a = c = g;
                            continue e
                        }
                        v = v.parentNode
                    }
                }
                a = a.return
            }
        _c(function() {
            var R = c
              , q = rr(n)
              , G = [];
            e: {
                var L = tf.get(e);
                if (L !== void 0) {
                    var D = bi
                      , $ = e;
                    switch (e) {
                    case "keypress":
                        if (yi(n) === 0)
                            break e;
                    case "keydown":
                    case "keyup":
                        D = t0;
                        break;
                    case "focusin":
                        $ = "focus",
                        D = hr;
                        break;
                    case "focusout":
                        $ = "blur",
                        D = hr;
                        break;
                    case "beforeblur":
                    case "afterblur":
                        D = hr;
                        break;
                    case "click":
                        if (n.button === 2)
                            break e;
                    case "auxclick":
                    case "dblclick":
                    case "mousedown":
                    case "mousemove":
                    case "mouseup":
                    case "mouseout":
                    case "mouseover":
                    case "contextmenu":
                        D = Oc;
                        break;
                    case "drag":
                    case "dragend":
                    case "dragenter":
                    case "dragexit":
                    case "dragleave":
                    case "dragover":
                    case "dragstart":
                    case "drop":
                        D = Vp;
                        break;
                    case "touchcancel":
                    case "touchend":
                    case "touchmove":
                    case "touchstart":
                        D = l0;
                        break;
                    case Wc:
                    case Ic:
                    case Pc:
                        D = Zp;
                        break;
                    case ef:
                        D = s0;
                        break;
                    case "scroll":
                    case "scrollend":
                        D = Gp;
                        break;
                    case "wheel":
                        D = o0;
                        break;
                    case "copy":
                    case "cut":
                    case "paste":
                        D = Fp;
                        break;
                    case "gotpointercapture":
                    case "lostpointercapture":
                    case "pointercancel":
                    case "pointerdown":
                    case "pointermove":
                    case "pointerout":
                    case "pointerover":
                    case "pointerup":
                        D = Lc;
                        break;
                    case "toggle":
                    case "beforetoggle":
                        D = c0
                    }
                    var ae = (t & 4) !== 0
                      , Re = !ae && (e === "scroll" || e === "scrollend")
                      , A = ae ? L !== null ? L + "Capture" : null : L;
                    ae = [];
                    for (var _ = R, O; _ !== null; ) {
                        var B = _;
                        if (O = B.stateNode,
                        B = B.tag,
                        B !== 5 && B !== 26 && B !== 27 || O === null || A === null || (B = ll(_, A),
                        B != null && ae.push(ql(_, B, O))),
                        Re)
                            break;
                        _ = _.return
                    }
                    0 < ae.length && (L = new D(L,$,null,n,q),
                    G.push({
                        event: L,
                        listeners: ae
                    }))
                }
            }
            if ((t & 7) === 0) {
                e: {
                    if (L = e === "mouseover" || e === "pointerover",
                    D = e === "mouseout" || e === "pointerout",
                    L && n !== sr && ($ = n.relatedTarget || n.fromElement) && (ra($) || $[sa]))
                        break e;
                    if ((D || L) && (L = q.window === q ? q : (L = q.ownerDocument) ? L.defaultView || L.parentWindow : window,
                    D ? ($ = n.relatedTarget || n.toElement,
                    D = R,
                    $ = $ ? ra($) : null,
                    $ !== null && (Re = d($),
                    ae = $.tag,
                    $ !== Re || ae !== 5 && ae !== 27 && ae !== 6) && ($ = null)) : (D = null,
                    $ = R),
                    D !== $)) {
                        if (ae = Oc,
                        B = "onMouseLeave",
                        A = "onMouseEnter",
                        _ = "mouse",
                        (e === "pointerout" || e === "pointerover") && (ae = Lc,
                        B = "onPointerLeave",
                        A = "onPointerEnter",
                        _ = "pointer"),
                        Re = D == null ? L : al(D),
                        O = $ == null ? L : al($),
                        L = new ae(B,_ + "leave",D,n,q),
                        L.target = Re,
                        L.relatedTarget = O,
                        B = null,
                        ra(q) === R && (ae = new ae(A,_ + "enter",$,n,q),
                        ae.target = O,
                        ae.relatedTarget = Re,
                        B = ae),
                        Re = B,
                        D && $)
                            t: {
                                for (ae = ux,
                                A = D,
                                _ = $,
                                O = 0,
                                B = A; B; B = ae(B))
                                    O++;
                                B = 0;
                                for (var ee = _; ee; ee = ae(ee))
                                    B++;
                                for (; 0 < O - B; )
                                    A = ae(A),
                                    O--;
                                for (; 0 < B - O; )
                                    _ = ae(_),
                                    B--;
                                for (; O--; ) {
                                    if (A === _ || _ !== null && A === _.alternate) {
                                        ae = A;
                                        break t
                                    }
                                    A = ae(A),
                                    _ = ae(_)
                                }
                                ae = null
                            }
                        else
                            ae = null;
                        D !== null && Nh(G, L, D, ae, !1),
                        $ !== null && Re !== null && Nh(G, Re, $, ae, !0)
                    }
                }
                e: {
                    if (L = R ? al(R) : window,
                    D = L.nodeName && L.nodeName.toLowerCase(),
                    D === "select" || D === "input" && L.type === "file")
                        var we = kc;
                    else if (Hc(L))
                        if (Gc)
                            we = b0;
                        else {
                            we = y0;
                            var P = x0
                        }
                    else
                        D = L.nodeName,
                        !D || D.toLowerCase() !== "input" || L.type !== "checkbox" && L.type !== "radio" ? R && ir(R.elementType) && (we = kc) : we = v0;
                    if (we && (we = we(e, R))) {
                        Bc(G, we, n, q);
                        break e
                    }
                    P && P(e, L, R),
                    e === "focusout" && R && L.type === "number" && R.memoizedProps.value != null && lr(L, "number", L.value)
                }
                switch (P = R ? al(R) : window,
                e) {
                case "focusin":
                    (Hc(P) || P.contentEditable === "true") && (pa = P,
                    vr = R,
                    dl = null);
                    break;
                case "focusout":
                    dl = vr = pa = null;
                    break;
                case "mousedown":
                    br = !0;
                    break;
                case "contextmenu":
                case "mouseup":
                case "dragend":
                    br = !1,
                    Jc(G, n, q);
                    break;
                case "selectionchange":
                    if (S0)
                        break;
                case "keydown":
                case "keyup":
                    Jc(G, n, q)
                }
                var ce;
                if (gr)
                    e: {
                        switch (e) {
                        case "compositionstart":
                            var xe = "onCompositionStart";
                            break e;
                        case "compositionend":
                            xe = "onCompositionEnd";
                            break e;
                        case "compositionupdate":
                            xe = "onCompositionUpdate";
                            break e
                        }
                        xe = void 0
                    }
                else
                    ga ? Uc(e, n) && (xe = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (xe = "onCompositionStart");
                xe && (Mc && n.locale !== "ko" && (ga || xe !== "onCompositionStart" ? xe === "onCompositionEnd" && ga && (ce = Tc()) : (yn = q,
                cr = "value"in yn ? yn.value : yn.textContent,
                ga = !0)),
                P = cs(R, xe),
                0 < P.length && (xe = new Rc(xe,e,null,n,q),
                G.push({
                    event: xe,
                    listeners: P
                }),
                ce ? xe.data = ce : (ce = qc(n),
                ce !== null && (xe.data = ce)))),
                (ce = d0 ? h0(e, n) : m0(e, n)) && (xe = cs(R, "onBeforeInput"),
                0 < xe.length && (P = new Rc("onBeforeInput","beforeinput",null,n,q),
                G.push({
                    event: P,
                    listeners: xe
                }),
                P.data = ce)),
                ix(G, e, R, n, q)
            }
            Sh(G, t)
        })
    }
    function ql(e, t, n) {
        return {
            instance: e,
            listener: t,
            currentTarget: n
        }
    }
    function cs(e, t) {
        for (var n = t + "Capture", a = []; e !== null; ) {
            var s = e
              , c = s.stateNode;
            if (s = s.tag,
            s !== 5 && s !== 26 && s !== 27 || c === null || (s = ll(e, n),
            s != null && a.unshift(ql(e, s, c)),
            s = ll(e, t),
            s != null && a.push(ql(e, s, c))),
            e.tag === 3)
                return a;
            e = e.return
        }
        return []
    }
    function ux(e) {
        if (e === null)
            return null;
        do
            e = e.return;
        while (e && e.tag !== 5 && e.tag !== 27);
        return e || null
    }
    function Nh(e, t, n, a, s) {
        for (var c = t._reactName, g = []; n !== null && n !== a; ) {
            var v = n
              , E = v.alternate
              , R = v.stateNode;
            if (v = v.tag,
            E !== null && E === a)
                break;
            v !== 5 && v !== 26 && v !== 27 || R === null || (E = R,
            s ? (R = ll(n, c),
            R != null && g.unshift(ql(n, R, E))) : s || (R = ll(n, c),
            R != null && g.push(ql(n, R, E)))),
            n = n.return
        }
        g.length !== 0 && e.push({
            event: t,
            listeners: g
        })
    }
    var cx = /\r\n?/g
      , fx = /\u0000|\uFFFD/g;
    function Eh(e) {
        return (typeof e == "string" ? e : "" + e).replace(cx, `
`).replace(fx, "")
    }
    function Ch(e, t) {
        return t = Eh(t),
        Eh(e) === t
    }
    function Oe(e, t, n, a, s, c) {
        switch (n) {
        case "children":
            typeof a == "string" ? t === "body" || t === "textarea" && a === "" || da(e, a) : (typeof a == "number" || typeof a == "bigint") && t !== "body" && da(e, "" + a);
            break;
        case "className":
            mi(e, "class", a);
            break;
        case "tabIndex":
            mi(e, "tabindex", a);
            break;
        case "dir":
        case "role":
        case "viewBox":
        case "width":
        case "height":
            mi(e, n, a);
            break;
        case "style":
            Ec(e, a, c);
            break;
        case "data":
            if (t !== "object") {
                mi(e, "data", a);
                break
            }
        case "src":
        case "href":
            if (a === "" && (t !== "a" || n !== "href")) {
                e.removeAttribute(n);
                break
            }
            if (a == null || typeof a == "function" || typeof a == "symbol" || typeof a == "boolean") {
                e.removeAttribute(n);
                break
            }
            a = pi("" + a),
            e.setAttribute(n, a);
            break;
        case "action":
        case "formAction":
            if (typeof a == "function") {
                e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
                break
            } else
                typeof c == "function" && (n === "formAction" ? (t !== "input" && Oe(e, t, "name", s.name, s, null),
                Oe(e, t, "formEncType", s.formEncType, s, null),
                Oe(e, t, "formMethod", s.formMethod, s, null),
                Oe(e, t, "formTarget", s.formTarget, s, null)) : (Oe(e, t, "encType", s.encType, s, null),
                Oe(e, t, "method", s.method, s, null),
                Oe(e, t, "target", s.target, s, null)));
            if (a == null || typeof a == "symbol" || typeof a == "boolean") {
                e.removeAttribute(n);
                break
            }
            a = pi("" + a),
            e.setAttribute(n, a);
            break;
        case "onClick":
            a != null && (e.onclick = Wt);
            break;
        case "onScroll":
            a != null && me("scroll", e);
            break;
        case "onScrollEnd":
            a != null && me("scrollend", e);
            break;
        case "dangerouslySetInnerHTML":
            if (a != null) {
                if (typeof a != "object" || !("__html"in a))
                    throw Error(u(61));
                if (n = a.__html,
                n != null) {
                    if (s.children != null)
                        throw Error(u(60));
                    e.innerHTML = n
                }
            }
            break;
        case "multiple":
            e.multiple = a && typeof a != "function" && typeof a != "symbol";
            break;
        case "muted":
            e.muted = a && typeof a != "function" && typeof a != "symbol";
            break;
        case "suppressContentEditableWarning":
        case "suppressHydrationWarning":
        case "defaultValue":
        case "defaultChecked":
        case "innerHTML":
        case "ref":
            break;
        case "autoFocus":
            break;
        case "xlinkHref":
            if (a == null || typeof a == "function" || typeof a == "boolean" || typeof a == "symbol") {
                e.removeAttribute("xlink:href");
                break
            }
            n = pi("" + a),
            e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
            break;
        case "contentEditable":
        case "spellCheck":
        case "draggable":
        case "value":
        case "autoReverse":
        case "externalResourcesRequired":
        case "focusable":
        case "preserveAlpha":
            a != null && typeof a != "function" && typeof a != "symbol" ? e.setAttribute(n, "" + a) : e.removeAttribute(n);
            break;
        case "inert":
        case "allowFullScreen":
        case "async":
        case "autoPlay":
        case "controls":
        case "default":
        case "defer":
        case "disabled":
        case "disablePictureInPicture":
        case "disableRemotePlayback":
        case "formNoValidate":
        case "hidden":
        case "loop":
        case "noModule":
        case "noValidate":
        case "open":
        case "playsInline":
        case "readOnly":
        case "required":
        case "reversed":
        case "scoped":
        case "seamless":
        case "itemScope":
            a && typeof a != "function" && typeof a != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
            break;
        case "capture":
        case "download":
            a === !0 ? e.setAttribute(n, "") : a !== !1 && a != null && typeof a != "function" && typeof a != "symbol" ? e.setAttribute(n, a) : e.removeAttribute(n);
            break;
        case "cols":
        case "rows":
        case "size":
        case "span":
            a != null && typeof a != "function" && typeof a != "symbol" && !isNaN(a) && 1 <= a ? e.setAttribute(n, a) : e.removeAttribute(n);
            break;
        case "rowSpan":
        case "start":
            a == null || typeof a == "function" || typeof a == "symbol" || isNaN(a) ? e.removeAttribute(n) : e.setAttribute(n, a);
            break;
        case "popover":
            me("beforetoggle", e),
            me("toggle", e),
            hi(e, "popover", a);
            break;
        case "xlinkActuate":
            $t(e, "http://www.w3.org/1999/xlink", "xlink:actuate", a);
            break;
        case "xlinkArcrole":
            $t(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", a);
            break;
        case "xlinkRole":
            $t(e, "http://www.w3.org/1999/xlink", "xlink:role", a);
            break;
        case "xlinkShow":
            $t(e, "http://www.w3.org/1999/xlink", "xlink:show", a);
            break;
        case "xlinkTitle":
            $t(e, "http://www.w3.org/1999/xlink", "xlink:title", a);
            break;
        case "xlinkType":
            $t(e, "http://www.w3.org/1999/xlink", "xlink:type", a);
            break;
        case "xmlBase":
            $t(e, "http://www.w3.org/XML/1998/namespace", "xml:base", a);
            break;
        case "xmlLang":
            $t(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", a);
            break;
        case "xmlSpace":
            $t(e, "http://www.w3.org/XML/1998/namespace", "xml:space", a);
            break;
        case "is":
            hi(e, "is", a);
            break;
        case "innerText":
        case "textContent":
            break;
        default:
            (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") && (n = Bp.get(n) || n,
            hi(e, n, a))
        }
    }
    function Zo(e, t, n, a, s, c) {
        switch (n) {
        case "style":
            Ec(e, a, c);
            break;
        case "dangerouslySetInnerHTML":
            if (a != null) {
                if (typeof a != "object" || !("__html"in a))
                    throw Error(u(61));
                if (n = a.__html,
                n != null) {
                    if (s.children != null)
                        throw Error(u(60));
                    e.innerHTML = n
                }
            }
            break;
        case "children":
            typeof a == "string" ? da(e, a) : (typeof a == "number" || typeof a == "bigint") && da(e, "" + a);
            break;
        case "onScroll":
            a != null && me("scroll", e);
            break;
        case "onScrollEnd":
            a != null && me("scrollend", e);
            break;
        case "onClick":
            a != null && (e.onclick = Wt);
            break;
        case "suppressContentEditableWarning":
        case "suppressHydrationWarning":
        case "innerHTML":
        case "ref":
            break;
        case "innerText":
        case "textContent":
            break;
        default:
            if (!pc.hasOwnProperty(n))
                e: {
                    if (n[0] === "o" && n[1] === "n" && (s = n.endsWith("Capture"),
                    t = n.slice(2, s ? n.length - 7 : void 0),
                    c = e[it] || null,
                    c = c != null ? c[n] : null,
                    typeof c == "function" && e.removeEventListener(t, c, s),
                    typeof a == "function")) {
                        typeof c != "function" && c !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)),
                        e.addEventListener(t, a, s);
                        break e
                    }
                    n in e ? e[n] = a : a === !0 ? e.setAttribute(n, "") : hi(e, n, a)
                }
        }
    }
    function et(e, t, n) {
        switch (t) {
        case "div":
        case "span":
        case "svg":
        case "path":
        case "a":
        case "g":
        case "p":
        case "li":
            break;
        case "img":
            me("error", e),
            me("load", e);
            var a = !1, s = !1, c;
            for (c in n)
                if (n.hasOwnProperty(c)) {
                    var g = n[c];
                    if (g != null)
                        switch (c) {
                        case "src":
                            a = !0;
                            break;
                        case "srcSet":
                            s = !0;
                            break;
                        case "children":
                        case "dangerouslySetInnerHTML":
                            throw Error(u(137, t));
                        default:
                            Oe(e, t, c, g, n, null)
                        }
                }
            s && Oe(e, t, "srcSet", n.srcSet, n, null),
            a && Oe(e, t, "src", n.src, n, null);
            return;
        case "input":
            me("invalid", e);
            var v = c = g = s = null
              , E = null
              , R = null;
            for (a in n)
                if (n.hasOwnProperty(a)) {
                    var q = n[a];
                    if (q != null)
                        switch (a) {
                        case "name":
                            s = q;
                            break;
                        case "type":
                            g = q;
                            break;
                        case "checked":
                            E = q;
                            break;
                        case "defaultChecked":
                            R = q;
                            break;
                        case "value":
                            c = q;
                            break;
                        case "defaultValue":
                            v = q;
                            break;
                        case "children":
                        case "dangerouslySetInnerHTML":
                            if (q != null)
                                throw Error(u(137, t));
                            break;
                        default:
                            Oe(e, t, a, q, n, null)
                        }
                }
            wc(e, c, v, E, R, g, s, !1);
            return;
        case "select":
            me("invalid", e),
            a = g = c = null;
            for (s in n)
                if (n.hasOwnProperty(s) && (v = n[s],
                v != null))
                    switch (s) {
                    case "value":
                        c = v;
                        break;
                    case "defaultValue":
                        g = v;
                        break;
                    case "multiple":
                        a = v;
                    default:
                        Oe(e, t, s, v, n, null)
                    }
            t = c,
            n = g,
            e.multiple = !!a,
            t != null ? fa(e, !!a, t, !1) : n != null && fa(e, !!a, n, !0);
            return;
        case "textarea":
            me("invalid", e),
            c = s = a = null;
            for (g in n)
                if (n.hasOwnProperty(g) && (v = n[g],
                v != null))
                    switch (g) {
                    case "value":
                        a = v;
                        break;
                    case "defaultValue":
                        s = v;
                        break;
                    case "children":
                        c = v;
                        break;
                    case "dangerouslySetInnerHTML":
                        if (v != null)
                            throw Error(u(91));
                        break;
                    default:
                        Oe(e, t, g, v, n, null)
                    }
            jc(e, a, s, c);
            return;
        case "option":
            for (E in n)
                n.hasOwnProperty(E) && (a = n[E],
                a != null) && (E === "selected" ? e.selected = a && typeof a != "function" && typeof a != "symbol" : Oe(e, t, E, a, n, null));
            return;
        case "dialog":
            me("beforetoggle", e),
            me("toggle", e),
            me("cancel", e),
            me("close", e);
            break;
        case "iframe":
        case "object":
            me("load", e);
            break;
        case "video":
        case "audio":
            for (a = 0; a < Ul.length; a++)
                me(Ul[a], e);
            break;
        case "image":
            me("error", e),
            me("load", e);
            break;
        case "details":
            me("toggle", e);
            break;
        case "embed":
        case "source":
        case "link":
            me("error", e),
            me("load", e);
        case "area":
        case "base":
        case "br":
        case "col":
        case "hr":
        case "keygen":
        case "meta":
        case "param":
        case "track":
        case "wbr":
        case "menuitem":
            for (R in n)
                if (n.hasOwnProperty(R) && (a = n[R],
                a != null))
                    switch (R) {
                    case "children":
                    case "dangerouslySetInnerHTML":
                        throw Error(u(137, t));
                    default:
                        Oe(e, t, R, a, n, null)
                    }
            return;
        default:
            if (ir(t)) {
                for (q in n)
                    n.hasOwnProperty(q) && (a = n[q],
                    a !== void 0 && Zo(e, t, q, a, n, void 0));
                return
            }
        }
        for (v in n)
            n.hasOwnProperty(v) && (a = n[v],
            a != null && Oe(e, t, v, a, n, null))
    }
    function dx(e, t, n, a) {
        switch (t) {
        case "div":
        case "span":
        case "svg":
        case "path":
        case "a":
        case "g":
        case "p":
        case "li":
            break;
        case "input":
            var s = null
              , c = null
              , g = null
              , v = null
              , E = null
              , R = null
              , q = null;
            for (D in n) {
                var G = n[D];
                if (n.hasOwnProperty(D) && G != null)
                    switch (D) {
                    case "checked":
                        break;
                    case "value":
                        break;
                    case "defaultValue":
                        E = G;
                    default:
                        a.hasOwnProperty(D) || Oe(e, t, D, null, a, G)
                    }
            }
            for (var L in a) {
                var D = a[L];
                if (G = n[L],
                a.hasOwnProperty(L) && (D != null || G != null))
                    switch (L) {
                    case "type":
                        c = D;
                        break;
                    case "name":
                        s = D;
                        break;
                    case "checked":
                        R = D;
                        break;
                    case "defaultChecked":
                        q = D;
                        break;
                    case "value":
                        g = D;
                        break;
                    case "defaultValue":
                        v = D;
                        break;
                    case "children":
                    case "dangerouslySetInnerHTML":
                        if (D != null)
                            throw Error(u(137, t));
                        break;
                    default:
                        D !== G && Oe(e, t, L, D, a, G)
                    }
            }
            ar(e, g, v, E, R, q, c, s);
            return;
        case "select":
            D = g = v = L = null;
            for (c in n)
                if (E = n[c],
                n.hasOwnProperty(c) && E != null)
                    switch (c) {
                    case "value":
                        break;
                    case "multiple":
                        D = E;
                    default:
                        a.hasOwnProperty(c) || Oe(e, t, c, null, a, E)
                    }
            for (s in a)
                if (c = a[s],
                E = n[s],
                a.hasOwnProperty(s) && (c != null || E != null))
                    switch (s) {
                    case "value":
                        L = c;
                        break;
                    case "defaultValue":
                        v = c;
                        break;
                    case "multiple":
                        g = c;
                    default:
                        c !== E && Oe(e, t, s, c, a, E)
                    }
            t = v,
            n = g,
            a = D,
            L != null ? fa(e, !!n, L, !1) : !!a != !!n && (t != null ? fa(e, !!n, t, !0) : fa(e, !!n, n ? [] : "", !1));
            return;
        case "textarea":
            D = L = null;
            for (v in n)
                if (s = n[v],
                n.hasOwnProperty(v) && s != null && !a.hasOwnProperty(v))
                    switch (v) {
                    case "value":
                        break;
                    case "children":
                        break;
                    default:
                        Oe(e, t, v, null, a, s)
                    }
            for (g in a)
                if (s = a[g],
                c = n[g],
                a.hasOwnProperty(g) && (s != null || c != null))
                    switch (g) {
                    case "value":
                        L = s;
                        break;
                    case "defaultValue":
                        D = s;
                        break;
                    case "children":
                        break;
                    case "dangerouslySetInnerHTML":
                        if (s != null)
                            throw Error(u(91));
                        break;
                    default:
                        s !== c && Oe(e, t, g, s, a, c)
                    }
            Sc(e, L, D);
            return;
        case "option":
            for (var $ in n)
                L = n[$],
                n.hasOwnProperty($) && L != null && !a.hasOwnProperty($) && ($ === "selected" ? e.selected = !1 : Oe(e, t, $, null, a, L));
            for (E in a)
                L = a[E],
                D = n[E],
                a.hasOwnProperty(E) && L !== D && (L != null || D != null) && (E === "selected" ? e.selected = L && typeof L != "function" && typeof L != "symbol" : Oe(e, t, E, L, a, D));
            return;
        case "img":
        case "link":
        case "area":
        case "base":
        case "br":
        case "col":
        case "embed":
        case "hr":
        case "keygen":
        case "meta":
        case "param":
        case "source":
        case "track":
        case "wbr":
        case "menuitem":
            for (var ae in n)
                L = n[ae],
                n.hasOwnProperty(ae) && L != null && !a.hasOwnProperty(ae) && Oe(e, t, ae, null, a, L);
            for (R in a)
                if (L = a[R],
                D = n[R],
                a.hasOwnProperty(R) && L !== D && (L != null || D != null))
                    switch (R) {
                    case "children":
                    case "dangerouslySetInnerHTML":
                        if (L != null)
                            throw Error(u(137, t));
                        break;
                    default:
                        Oe(e, t, R, L, a, D)
                    }
            return;
        default:
            if (ir(t)) {
                for (var Re in n)
                    L = n[Re],
                    n.hasOwnProperty(Re) && L !== void 0 && !a.hasOwnProperty(Re) && Zo(e, t, Re, void 0, a, L);
                for (q in a)
                    L = a[q],
                    D = n[q],
                    !a.hasOwnProperty(q) || L === D || L === void 0 && D === void 0 || Zo(e, t, q, L, a, D);
                return
            }
        }
        for (var A in n)
            L = n[A],
            n.hasOwnProperty(A) && L != null && !a.hasOwnProperty(A) && Oe(e, t, A, null, a, L);
        for (G in a)
            L = a[G],
            D = n[G],
            !a.hasOwnProperty(G) || L === D || L == null && D == null || Oe(e, t, G, L, a, D)
    }
    function _h(e) {
        switch (e) {
        case "css":
        case "script":
        case "font":
        case "img":
        case "image":
        case "input":
        case "link":
            return !0;
        default:
            return !1
        }
    }
    function hx() {
        if (typeof performance.getEntriesByType == "function") {
            for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), a = 0; a < n.length; a++) {
                var s = n[a]
                  , c = s.transferSize
                  , g = s.initiatorType
                  , v = s.duration;
                if (c && v && _h(g)) {
                    for (g = 0,
                    v = s.responseEnd,
                    a += 1; a < n.length; a++) {
                        var E = n[a]
                          , R = E.startTime;
                        if (R > v)
                            break;
                        var q = E.transferSize
                          , G = E.initiatorType;
                        q && _h(G) && (E = E.responseEnd,
                        g += q * (E < v ? 1 : (v - R) / (E - R)))
                    }
                    if (--a,
                    t += 8 * (c + g) / (s.duration / 1e3),
                    e++,
                    10 < e)
                        break
                }
            }
            if (0 < e)
                return t / e / 1e6
        }
        return navigator.connection && (e = navigator.connection.downlink,
        typeof e == "number") ? e : 5
    }
    var Ko = null
      , Fo = null;
    function fs(e) {
        return e.nodeType === 9 ? e : e.ownerDocument
    }
    function Th(e) {
        switch (e) {
        case "http://www.w3.org/2000/svg":
            return 1;
        case "http://www.w3.org/1998/Math/MathML":
            return 2;
        default:
            return 0
        }
    }
    function Ah(e, t) {
        if (e === 0)
            switch (t) {
            case "svg":
                return 1;
            case "math":
                return 2;
            default:
                return 0
            }
        return e === 1 && t === "foreignObject" ? 0 : e
    }
    function Jo(e, t) {
        return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null
    }
    var $o = null;
    function mx() {
        var e = window.event;
        return e && e.type === "popstate" ? e === $o ? !1 : ($o = e,
        !0) : ($o = null,
        !1)
    }
    var Oh = typeof setTimeout == "function" ? setTimeout : void 0
      , gx = typeof clearTimeout == "function" ? clearTimeout : void 0
      , Rh = typeof Promise == "function" ? Promise : void 0
      , px = typeof queueMicrotask == "function" ? queueMicrotask : typeof Rh < "u" ? function(e) {
        return Rh.resolve(null).then(e).catch(xx)
    }
    : Oh;
    function xx(e) {
        setTimeout(function() {
            throw e
        })
    }
    function zn(e) {
        return e === "head"
    }
    function Lh(e, t) {
        var n = t
          , a = 0;
        do {
            var s = n.nextSibling;
            if (e.removeChild(n),
            s && s.nodeType === 8)
                if (n = s.data,
                n === "/$" || n === "/&") {
                    if (a === 0) {
                        e.removeChild(s),
                        Va(t);
                        return
                    }
                    a--
                } else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&")
                    a++;
                else if (n === "html")
                    Hl(e.ownerDocument.documentElement);
                else if (n === "head") {
                    n = e.ownerDocument.head,
                    Hl(n);
                    for (var c = n.firstChild; c; ) {
                        var g = c.nextSibling
                          , v = c.nodeName;
                        c[nl] || v === "SCRIPT" || v === "STYLE" || v === "LINK" && c.rel.toLowerCase() === "stylesheet" || n.removeChild(c),
                        c = g
                    }
                } else
                    n === "body" && Hl(e.ownerDocument.body);
            n = s
        } while (n);
        Va(t)
    }
    function Mh(e, t) {
        var n = e;
        e = 0;
        do {
            var a = n.nextSibling;
            if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display,
            n.style.display = "none") : (n.style.display = n._stashedDisplay || "",
            n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue,
            n.nodeValue = "") : n.nodeValue = n._stashedText || ""),
            a && a.nodeType === 8)
                if (n = a.data,
                n === "/$") {
                    if (e === 0)
                        break;
                    e--
                } else
                    n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
            n = a
        } while (n)
    }
    function Wo(e) {
        var t = e.firstChild;
        for (t && t.nodeType === 10 && (t = t.nextSibling); t; ) {
            var n = t;
            switch (t = t.nextSibling,
            n.nodeName) {
            case "HTML":
            case "HEAD":
            case "BODY":
                Wo(n),
                tr(n);
                continue;
            case "SCRIPT":
            case "STYLE":
                continue;
            case "LINK":
                if (n.rel.toLowerCase() === "stylesheet")
                    continue
            }
            e.removeChild(n)
        }
    }
    function yx(e, t, n, a) {
        for (; e.nodeType === 1; ) {
            var s = n;
            if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
                if (!a && (e.nodeName !== "INPUT" || e.type !== "hidden"))
                    break
            } else if (a) {
                if (!e[nl])
                    switch (t) {
                    case "meta":
                        if (!e.hasAttribute("itemprop"))
                            break;
                        return e;
                    case "link":
                        if (c = e.getAttribute("rel"),
                        c === "stylesheet" && e.hasAttribute("data-precedence"))
                            break;
                        if (c !== s.rel || e.getAttribute("href") !== (s.href == null || s.href === "" ? null : s.href) || e.getAttribute("crossorigin") !== (s.crossOrigin == null ? null : s.crossOrigin) || e.getAttribute("title") !== (s.title == null ? null : s.title))
                            break;
                        return e;
                    case "style":
                        if (e.hasAttribute("data-precedence"))
                            break;
                        return e;
                    case "script":
                        if (c = e.getAttribute("src"),
                        (c !== (s.src == null ? null : s.src) || e.getAttribute("type") !== (s.type == null ? null : s.type) || e.getAttribute("crossorigin") !== (s.crossOrigin == null ? null : s.crossOrigin)) && c && e.hasAttribute("async") && !e.hasAttribute("itemprop"))
                            break;
                        return e;
                    default:
                        return e
                    }
            } else if (t === "input" && e.type === "hidden") {
                var c = s.name == null ? null : "" + s.name;
                if (s.type === "hidden" && e.getAttribute("name") === c)
                    return e
            } else
                return e;
            if (e = Ot(e.nextSibling),
            e === null)
                break
        }
        return null
    }
    function vx(e, t, n) {
        if (t === "")
            return null;
        for (; e.nodeType !== 3; )
            if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = Ot(e.nextSibling),
            e === null))
                return null;
        return e
    }
    function Dh(e, t) {
        for (; e.nodeType !== 8; )
            if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = Ot(e.nextSibling),
            e === null))
                return null;
        return e
    }
    function Io(e) {
        return e.data === "$?" || e.data === "$~"
    }
    function Po(e) {
        return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading"
    }
    function bx(e, t) {
        var n = e.ownerDocument;
        if (e.data === "$~")
            e._reactRetry = t;
        else if (e.data !== "$?" || n.readyState !== "loading")
            t();
        else {
            var a = function() {
                t(),
                n.removeEventListener("DOMContentLoaded", a)
            };
            n.addEventListener("DOMContentLoaded", a),
            e._reactRetry = a
        }
    }
    function Ot(e) {
        for (; e != null; e = e.nextSibling) {
            var t = e.nodeType;
            if (t === 1 || t === 3)
                break;
            if (t === 8) {
                if (t = e.data,
                t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F")
                    break;
                if (t === "/$" || t === "/&")
                    return null
            }
        }
        return e
    }
    var eu = null;
    function zh(e) {
        e = e.nextSibling;
        for (var t = 0; e; ) {
            if (e.nodeType === 8) {
                var n = e.data;
                if (n === "/$" || n === "/&") {
                    if (t === 0)
                        return Ot(e.nextSibling);
                    t--
                } else
                    n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++
            }
            e = e.nextSibling
        }
        return null
    }
    function Uh(e) {
        e = e.previousSibling;
        for (var t = 0; e; ) {
            if (e.nodeType === 8) {
                var n = e.data;
                if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
                    if (t === 0)
                        return e;
                    t--
                } else
                    n !== "/$" && n !== "/&" || t++
            }
            e = e.previousSibling
        }
        return null
    }
    function qh(e, t, n) {
        switch (t = fs(n),
        e) {
        case "html":
            if (e = t.documentElement,
            !e)
                throw Error(u(452));
            return e;
        case "head":
            if (e = t.head,
            !e)
                throw Error(u(453));
            return e;
        case "body":
            if (e = t.body,
            !e)
                throw Error(u(454));
            return e;
        default:
            throw Error(u(451))
        }
    }
    function Hl(e) {
        for (var t = e.attributes; t.length; )
            e.removeAttributeNode(t[0]);
        tr(e)
    }
    var Rt = new Map
      , Hh = new Set;
    function ds(e) {
        return typeof e.getRootNode == "function" ? e.getRootNode() : e.nodeType === 9 ? e : e.ownerDocument
    }
    var mn = Q.d;
    Q.d = {
        f: wx,
        r: Sx,
        D: jx,
        C: Nx,
        L: Ex,
        m: Cx,
        X: Tx,
        S: _x,
        M: Ax
    };
    function wx() {
        var e = mn.f()
          , t = as();
        return e || t
    }
    function Sx(e) {
        var t = oa(e);
        t !== null && t.tag === 5 && t.type === "form" ? td(t) : mn.r(e)
    }
    var ka = typeof document > "u" ? null : document;
    function Bh(e, t, n) {
        var a = ka;
        if (a && typeof t == "string" && t) {
            var s = jt(t);
            s = 'link[rel="' + e + '"][href="' + s + '"]',
            typeof n == "string" && (s += '[crossorigin="' + n + '"]'),
            Hh.has(s) || (Hh.add(s),
            e = {
                rel: e,
                crossOrigin: n,
                href: t
            },
            a.querySelector(s) === null && (t = a.createElement("link"),
            et(t, "link", e),
            Ke(t),
            a.head.appendChild(t)))
        }
    }
    function jx(e) {
        mn.D(e),
        Bh("dns-prefetch", e, null)
    }
    function Nx(e, t) {
        mn.C(e, t),
        Bh("preconnect", e, t)
    }
    function Ex(e, t, n) {
        mn.L(e, t, n);
        var a = ka;
        if (a && e && t) {
            var s = 'link[rel="preload"][as="' + jt(t) + '"]';
            t === "image" && n && n.imageSrcSet ? (s += '[imagesrcset="' + jt(n.imageSrcSet) + '"]',
            typeof n.imageSizes == "string" && (s += '[imagesizes="' + jt(n.imageSizes) + '"]')) : s += '[href="' + jt(e) + '"]';
            var c = s;
            switch (t) {
            case "style":
                c = Ga(e);
                break;
            case "script":
                c = Ya(e)
            }
            Rt.has(c) || (e = y({
                rel: "preload",
                href: t === "image" && n && n.imageSrcSet ? void 0 : e,
                as: t
            }, n),
            Rt.set(c, e),
            a.querySelector(s) !== null || t === "style" && a.querySelector(Bl(c)) || t === "script" && a.querySelector(kl(c)) || (t = a.createElement("link"),
            et(t, "link", e),
            Ke(t),
            a.head.appendChild(t)))
        }
    }
    function Cx(e, t) {
        mn.m(e, t);
        var n = ka;
        if (n && e) {
            var a = t && typeof t.as == "string" ? t.as : "script"
              , s = 'link[rel="modulepreload"][as="' + jt(a) + '"][href="' + jt(e) + '"]'
              , c = s;
            switch (a) {
            case "audioworklet":
            case "paintworklet":
            case "serviceworker":
            case "sharedworker":
            case "worker":
            case "script":
                c = Ya(e)
            }
            if (!Rt.has(c) && (e = y({
                rel: "modulepreload",
                href: e
            }, t),
            Rt.set(c, e),
            n.querySelector(s) === null)) {
                switch (a) {
                case "audioworklet":
                case "paintworklet":
                case "serviceworker":
                case "sharedworker":
                case "worker":
                case "script":
                    if (n.querySelector(kl(c)))
                        return
                }
                a = n.createElement("link"),
                et(a, "link", e),
                Ke(a),
                n.head.appendChild(a)
            }
        }
    }
    function _x(e, t, n) {
        mn.S(e, t, n);
        var a = ka;
        if (a && e) {
            var s = ua(a).hoistableStyles
              , c = Ga(e);
            t = t || "default";
            var g = s.get(c);
            if (!g) {
                var v = {
                    loading: 0,
                    preload: null
                };
                if (g = a.querySelector(Bl(c)))
                    v.loading = 5;
                else {
                    e = y({
                        rel: "stylesheet",
                        href: e,
                        "data-precedence": t
                    }, n),
                    (n = Rt.get(c)) && tu(e, n);
                    var E = g = a.createElement("link");
                    Ke(E),
                    et(E, "link", e),
                    E._p = new Promise(function(R, q) {
                        E.onload = R,
                        E.onerror = q
                    }
                    ),
                    E.addEventListener("load", function() {
                        v.loading |= 1
                    }),
                    E.addEventListener("error", function() {
                        v.loading |= 2
                    }),
                    v.loading |= 4,
                    hs(g, t, a)
                }
                g = {
                    type: "stylesheet",
                    instance: g,
                    count: 1,
                    state: v
                },
                s.set(c, g)
            }
        }
    }
    function Tx(e, t) {
        mn.X(e, t);
        var n = ka;
        if (n && e) {
            var a = ua(n).hoistableScripts
              , s = Ya(e)
              , c = a.get(s);
            c || (c = n.querySelector(kl(s)),
            c || (e = y({
                src: e,
                async: !0
            }, t),
            (t = Rt.get(s)) && nu(e, t),
            c = n.createElement("script"),
            Ke(c),
            et(c, "link", e),
            n.head.appendChild(c)),
            c = {
                type: "script",
                instance: c,
                count: 1,
                state: null
            },
            a.set(s, c))
        }
    }
    function Ax(e, t) {
        mn.M(e, t);
        var n = ka;
        if (n && e) {
            var a = ua(n).hoistableScripts
              , s = Ya(e)
              , c = a.get(s);
            c || (c = n.querySelector(kl(s)),
            c || (e = y({
                src: e,
                async: !0,
                type: "module"
            }, t),
            (t = Rt.get(s)) && nu(e, t),
            c = n.createElement("script"),
            Ke(c),
            et(c, "link", e),
            n.head.appendChild(c)),
            c = {
                type: "script",
                instance: c,
                count: 1,
                state: null
            },
            a.set(s, c))
        }
    }
    function kh(e, t, n, a) {
        var s = (s = de.current) ? ds(s) : null;
        if (!s)
            throw Error(u(446));
        switch (e) {
        case "meta":
        case "title":
            return null;
        case "style":
            return typeof n.precedence == "string" && typeof n.href == "string" ? (t = Ga(n.href),
            n = ua(s).hoistableStyles,
            a = n.get(t),
            a || (a = {
                type: "style",
                instance: null,
                count: 0,
                state: null
            },
            n.set(t, a)),
            a) : {
                type: "void",
                instance: null,
                count: 0,
                state: null
            };
        case "link":
            if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
                e = Ga(n.href);
                var c = ua(s).hoistableStyles
                  , g = c.get(e);
                if (g || (s = s.ownerDocument || s,
                g = {
                    type: "stylesheet",
                    instance: null,
                    count: 0,
                    state: {
                        loading: 0,
                        preload: null
                    }
                },
                c.set(e, g),
                (c = s.querySelector(Bl(e))) && !c._p && (g.instance = c,
                g.state.loading = 5),
                Rt.has(e) || (n = {
                    rel: "preload",
                    as: "style",
                    href: n.href,
                    crossOrigin: n.crossOrigin,
                    integrity: n.integrity,
                    media: n.media,
                    hrefLang: n.hrefLang,
                    referrerPolicy: n.referrerPolicy
                },
                Rt.set(e, n),
                c || Ox(s, e, n, g.state))),
                t && a === null)
                    throw Error(u(528, ""));
                return g
            }
            if (t && a !== null)
                throw Error(u(529, ""));
            return null;
        case "script":
            return t = n.async,
            n = n.src,
            typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (t = Ya(n),
            n = ua(s).hoistableScripts,
            a = n.get(t),
            a || (a = {
                type: "script",
                instance: null,
                count: 0,
                state: null
            },
            n.set(t, a)),
            a) : {
                type: "void",
                instance: null,
                count: 0,
                state: null
            };
        default:
            throw Error(u(444, e))
        }
    }
    function Ga(e) {
        return 'href="' + jt(e) + '"'
    }
    function Bl(e) {
        return 'link[rel="stylesheet"][' + e + "]"
    }
    function Gh(e) {
        return y({}, e, {
            "data-precedence": e.precedence,
            precedence: null
        })
    }
    function Ox(e, t, n, a) {
        e.querySelector('link[rel="preload"][as="style"][' + t + "]") ? a.loading = 1 : (t = e.createElement("link"),
        a.preload = t,
        t.addEventListener("load", function() {
            return a.loading |= 1
        }),
        t.addEventListener("error", function() {
            return a.loading |= 2
        }),
        et(t, "link", n),
        Ke(t),
        e.head.appendChild(t))
    }
    function Ya(e) {
        return '[src="' + jt(e) + '"]'
    }
    function kl(e) {
        return "script[async]" + e
    }
    function Yh(e, t, n) {
        if (t.count++,
        t.instance === null)
            switch (t.type) {
            case "style":
                var a = e.querySelector('style[data-href~="' + jt(n.href) + '"]');
                if (a)
                    return t.instance = a,
                    Ke(a),
                    a;
                var s = y({}, n, {
                    "data-href": n.href,
                    "data-precedence": n.precedence,
                    href: null,
                    precedence: null
                });
                return a = (e.ownerDocument || e).createElement("style"),
                Ke(a),
                et(a, "style", s),
                hs(a, n.precedence, e),
                t.instance = a;
            case "stylesheet":
                s = Ga(n.href);
                var c = e.querySelector(Bl(s));
                if (c)
                    return t.state.loading |= 4,
                    t.instance = c,
                    Ke(c),
                    c;
                a = Gh(n),
                (s = Rt.get(s)) && tu(a, s),
                c = (e.ownerDocument || e).createElement("link"),
                Ke(c);
                var g = c;
                return g._p = new Promise(function(v, E) {
                    g.onload = v,
                    g.onerror = E
                }
                ),
                et(c, "link", a),
                t.state.loading |= 4,
                hs(c, n.precedence, e),
                t.instance = c;
            case "script":
                return c = Ya(n.src),
                (s = e.querySelector(kl(c))) ? (t.instance = s,
                Ke(s),
                s) : (a = n,
                (s = Rt.get(c)) && (a = y({}, n),
                nu(a, s)),
                e = e.ownerDocument || e,
                s = e.createElement("script"),
                Ke(s),
                et(s, "link", a),
                e.head.appendChild(s),
                t.instance = s);
            case "void":
                return null;
            default:
                throw Error(u(443, t.type))
            }
        else
            t.type === "stylesheet" && (t.state.loading & 4) === 0 && (a = t.instance,
            t.state.loading |= 4,
            hs(a, n.precedence, e));
        return t.instance
    }
    function hs(e, t, n) {
        for (var a = n.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'), s = a.length ? a[a.length - 1] : null, c = s, g = 0; g < a.length; g++) {
            var v = a[g];
            if (v.dataset.precedence === t)
                c = v;
            else if (c !== s)
                break
        }
        c ? c.parentNode.insertBefore(e, c.nextSibling) : (t = n.nodeType === 9 ? n.head : n,
        t.insertBefore(e, t.firstChild))
    }
    function tu(e, t) {
        e.crossOrigin == null && (e.crossOrigin = t.crossOrigin),
        e.referrerPolicy == null && (e.referrerPolicy = t.referrerPolicy),
        e.title == null && (e.title = t.title)
    }
    function nu(e, t) {
        e.crossOrigin == null && (e.crossOrigin = t.crossOrigin),
        e.referrerPolicy == null && (e.referrerPolicy = t.referrerPolicy),
        e.integrity == null && (e.integrity = t.integrity)
    }
    var ms = null;
    function Vh(e, t, n) {
        if (ms === null) {
            var a = new Map
              , s = ms = new Map;
            s.set(n, a)
        } else
            s = ms,
            a = s.get(n),
            a || (a = new Map,
            s.set(n, a));
        if (a.has(e))
            return a;
        for (a.set(e, null),
        n = n.getElementsByTagName(e),
        s = 0; s < n.length; s++) {
            var c = n[s];
            if (!(c[nl] || c[$e] || e === "link" && c.getAttribute("rel") === "stylesheet") && c.namespaceURI !== "http://www.w3.org/2000/svg") {
                var g = c.getAttribute(t) || "";
                g = e + g;
                var v = a.get(g);
                v ? v.push(c) : a.set(g, [c])
            }
        }
        return a
    }
    function Qh(e, t, n) {
        e = e.ownerDocument || e,
        e.head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null)
    }
    function Rx(e, t, n) {
        if (n === 1 || t.itemProp != null)
            return !1;
        switch (e) {
        case "meta":
        case "title":
            return !0;
        case "style":
            if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "")
                break;
            return !0;
        case "link":
            if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError)
                break;
            return t.rel === "stylesheet" ? (e = t.disabled,
            typeof t.precedence == "string" && e == null) : !0;
        case "script":
            if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string")
                return !0
        }
        return !1
    }
    function Xh(e) {
        return !(e.type === "stylesheet" && (e.state.loading & 3) === 0)
    }
    function Lx(e, t, n, a) {
        if (n.type === "stylesheet" && (typeof a.media != "string" || matchMedia(a.media).matches !== !1) && (n.state.loading & 4) === 0) {
            if (n.instance === null) {
                var s = Ga(a.href)
                  , c = t.querySelector(Bl(s));
                if (c) {
                    t = c._p,
                    t !== null && typeof t == "object" && typeof t.then == "function" && (e.count++,
                    e = gs.bind(e),
                    t.then(e, e)),
                    n.state.loading |= 4,
                    n.instance = c,
                    Ke(c);
                    return
                }
                c = t.ownerDocument || t,
                a = Gh(a),
                (s = Rt.get(s)) && tu(a, s),
                c = c.createElement("link"),
                Ke(c);
                var g = c;
                g._p = new Promise(function(v, E) {
                    g.onload = v,
                    g.onerror = E
                }
                ),
                et(c, "link", a),
                n.instance = c
            }
            e.stylesheets === null && (e.stylesheets = new Map),
            e.stylesheets.set(n, t),
            (t = n.state.preload) && (n.state.loading & 3) === 0 && (e.count++,
            n = gs.bind(e),
            t.addEventListener("load", n),
            t.addEventListener("error", n))
        }
    }
    var au = 0;
    function Mx(e, t) {
        return e.stylesheets && e.count === 0 && xs(e, e.stylesheets),
        0 < e.count || 0 < e.imgCount ? function(n) {
            var a = setTimeout(function() {
                if (e.stylesheets && xs(e, e.stylesheets),
                e.unsuspend) {
                    var c = e.unsuspend;
                    e.unsuspend = null,
                    c()
                }
            }, 6e4 + t);
            0 < e.imgBytes && au === 0 && (au = 62500 * hx());
            var s = setTimeout(function() {
                if (e.waitingForImages = !1,
                e.count === 0 && (e.stylesheets && xs(e, e.stylesheets),
                e.unsuspend)) {
                    var c = e.unsuspend;
                    e.unsuspend = null,
                    c()
                }
            }, (e.imgBytes > au ? 50 : 800) + t);
            return e.unsuspend = n,
            function() {
                e.unsuspend = null,
                clearTimeout(a),
                clearTimeout(s)
            }
        }
        : null
    }
    function gs() {
        if (this.count--,
        this.count === 0 && (this.imgCount === 0 || !this.waitingForImages)) {
            if (this.stylesheets)
                xs(this, this.stylesheets);
            else if (this.unsuspend) {
                var e = this.unsuspend;
                this.unsuspend = null,
                e()
            }
        }
    }
    var ps = null;
    function xs(e, t) {
        e.stylesheets = null,
        e.unsuspend !== null && (e.count++,
        ps = new Map,
        t.forEach(Dx, e),
        ps = null,
        gs.call(e))
    }
    function Dx(e, t) {
        if (!(t.state.loading & 4)) {
            var n = ps.get(e);
            if (n)
                var a = n.get(null);
            else {
                n = new Map,
                ps.set(e, n);
                for (var s = e.querySelectorAll("link[data-precedence],style[data-precedence]"), c = 0; c < s.length; c++) {
                    var g = s[c];
                    (g.nodeName === "LINK" || g.getAttribute("media") !== "not all") && (n.set(g.dataset.precedence, g),
                    a = g)
                }
                a && n.set(null, a)
            }
            s = t.instance,
            g = s.getAttribute("data-precedence"),
            c = n.get(g) || a,
            c === a && n.set(null, s),
            n.set(g, s),
            this.count++,
            a = gs.bind(this),
            s.addEventListener("load", a),
            s.addEventListener("error", a),
            c ? c.parentNode.insertBefore(s, c.nextSibling) : (e = e.nodeType === 9 ? e.head : e,
            e.insertBefore(s, e.firstChild)),
            t.state.loading |= 4
        }
    }
    var Gl = {
        $$typeof: Y,
        Provider: null,
        Consumer: null,
        _currentValue: te,
        _currentValue2: te,
        _threadCount: 0
    };
    function zx(e, t, n, a, s, c, g, v, E) {
        this.tag = 1,
        this.containerInfo = e,
        this.pingCache = this.current = this.pendingChildren = null,
        this.timeoutHandle = -1,
        this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null,
        this.callbackPriority = 0,
        this.expirationTimes = Ws(-1),
        this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0,
        this.entanglements = Ws(0),
        this.hiddenUpdates = Ws(null),
        this.identifierPrefix = a,
        this.onUncaughtError = s,
        this.onCaughtError = c,
        this.onRecoverableError = g,
        this.pooledCache = null,
        this.pooledCacheLanes = 0,
        this.formState = E,
        this.incompleteTransitions = new Map
    }
    function Zh(e, t, n, a, s, c, g, v, E, R, q, G) {
        return e = new zx(e,t,n,g,E,R,q,G,v),
        t = 1,
        c === !0 && (t |= 24),
        c = pt(3, null, null, t),
        e.current = c,
        c.stateNode = e,
        t = zr(),
        t.refCount++,
        e.pooledCache = t,
        t.refCount++,
        c.memoizedState = {
            element: a,
            isDehydrated: n,
            cache: t
        },
        Br(c),
        e
    }
    function Kh(e) {
        return e ? (e = va,
        e) : va
    }
    function Fh(e, t, n, a, s, c) {
        s = Kh(s),
        a.context === null ? a.context = s : a.pendingContext = s,
        a = Nn(t),
        a.payload = {
            element: n
        },
        c = c === void 0 ? null : c,
        c !== null && (a.callback = c),
        n = En(e, a, t),
        n !== null && (ft(n, e, t),
        vl(n, e, t))
    }
    function Jh(e, t) {
        if (e = e.memoizedState,
        e !== null && e.dehydrated !== null) {
            var n = e.retryLane;
            e.retryLane = n !== 0 && n < t ? n : t
        }
    }
    function lu(e, t) {
        Jh(e, t),
        (e = e.alternate) && Jh(e, t)
    }
    function $h(e) {
        if (e.tag === 13 || e.tag === 31) {
            var t = Kn(e, 67108864);
            t !== null && ft(t, e, 67108864),
            lu(e, 67108864)
        }
    }
    function Wh(e) {
        if (e.tag === 13 || e.tag === 31) {
            var t = wt();
            t = Is(t);
            var n = Kn(e, t);
            n !== null && ft(n, e, t),
            lu(e, t)
        }
    }
    var ys = !0;
    function Ux(e, t, n, a) {
        var s = z.T;
        z.T = null;
        var c = Q.p;
        try {
            Q.p = 2,
            iu(e, t, n, a)
        } finally {
            Q.p = c,
            z.T = s
        }
    }
    function qx(e, t, n, a) {
        var s = z.T;
        z.T = null;
        var c = Q.p;
        try {
            Q.p = 8,
            iu(e, t, n, a)
        } finally {
            Q.p = c,
            z.T = s
        }
    }
    function iu(e, t, n, a) {
        if (ys) {
            var s = su(a);
            if (s === null)
                Xo(e, t, a, vs, n),
                Ph(e, a);
            else if (Bx(s, e, t, n, a))
                a.stopPropagation();
            else if (Ph(e, a),
            t & 4 && -1 < Hx.indexOf(e)) {
                for (; s !== null; ) {
                    var c = oa(s);
                    if (c !== null)
                        switch (c.tag) {
                        case 3:
                            if (c = c.stateNode,
                            c.current.memoizedState.isDehydrated) {
                                var g = Yn(c.pendingLanes);
                                if (g !== 0) {
                                    var v = c;
                                    for (v.pendingLanes |= 2,
                                    v.entangledLanes |= 2; g; ) {
                                        var E = 1 << 31 - mt(g);
                                        v.entanglements[1] |= E,
                                        g &= ~E
                                    }
                                    Gt(c),
                                    (je & 6) === 0 && (ts = dt() + 500,
                                    zl(0))
                                }
                            }
                            break;
                        case 31:
                        case 13:
                            v = Kn(c, 2),
                            v !== null && ft(v, c, 2),
                            as(),
                            lu(c, 2)
                        }
                    if (c = su(a),
                    c === null && Xo(e, t, a, vs, n),
                    c === s)
                        break;
                    s = c
                }
                s !== null && a.stopPropagation()
            } else
                Xo(e, t, a, null, n)
        }
    }
    function su(e) {
        return e = rr(e),
        ru(e)
    }
    var vs = null;
    function ru(e) {
        if (vs = null,
        e = ra(e),
        e !== null) {
            var t = d(e);
            if (t === null)
                e = null;
            else {
                var n = t.tag;
                if (n === 13) {
                    if (e = m(t),
                    e !== null)
                        return e;
                    e = null
                } else if (n === 31) {
                    if (e = h(t),
                    e !== null)
                        return e;
                    e = null
                } else if (n === 3) {
                    if (t.stateNode.current.memoizedState.isDehydrated)
                        return t.tag === 3 ? t.stateNode.containerInfo : null;
                    e = null
                } else
                    t !== e && (e = null)
            }
        }
        return vs = e,
        null
    }
    function Ih(e) {
        switch (e) {
        case "beforetoggle":
        case "cancel":
        case "click":
        case "close":
        case "contextmenu":
        case "copy":
        case "cut":
        case "auxclick":
        case "dblclick":
        case "dragend":
        case "dragstart":
        case "drop":
        case "focusin":
        case "focusout":
        case "input":
        case "invalid":
        case "keydown":
        case "keypress":
        case "keyup":
        case "mousedown":
        case "mouseup":
        case "paste":
        case "pause":
        case "play":
        case "pointercancel":
        case "pointerdown":
        case "pointerup":
        case "ratechange":
        case "reset":
        case "resize":
        case "seeked":
        case "submit":
        case "toggle":
        case "touchcancel":
        case "touchend":
        case "touchstart":
        case "volumechange":
        case "change":
        case "selectionchange":
        case "textInput":
        case "compositionstart":
        case "compositionend":
        case "compositionupdate":
        case "beforeblur":
        case "afterblur":
        case "beforeinput":
        case "blur":
        case "fullscreenchange":
        case "focus":
        case "hashchange":
        case "popstate":
        case "select":
        case "selectstart":
            return 2;
        case "drag":
        case "dragenter":
        case "dragexit":
        case "dragleave":
        case "dragover":
        case "mousemove":
        case "mouseout":
        case "mouseover":
        case "pointermove":
        case "pointerout":
        case "pointerover":
        case "scroll":
        case "touchmove":
        case "wheel":
        case "mouseenter":
        case "mouseleave":
        case "pointerenter":
        case "pointerleave":
            return 8;
        case "message":
            switch (jp()) {
            case ic:
                return 2;
            case sc:
                return 8;
            case oi:
            case Np:
                return 32;
            case rc:
                return 268435456;
            default:
                return 32
            }
        default:
            return 32
        }
    }
    var ou = !1
      , Un = null
      , qn = null
      , Hn = null
      , Yl = new Map
      , Vl = new Map
      , Bn = []
      , Hx = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
    function Ph(e, t) {
        switch (e) {
        case "focusin":
        case "focusout":
            Un = null;
            break;
        case "dragenter":
        case "dragleave":
            qn = null;
            break;
        case "mouseover":
        case "mouseout":
            Hn = null;
            break;
        case "pointerover":
        case "pointerout":
            Yl.delete(t.pointerId);
            break;
        case "gotpointercapture":
        case "lostpointercapture":
            Vl.delete(t.pointerId)
        }
    }
    function Ql(e, t, n, a, s, c) {
        return e === null || e.nativeEvent !== c ? (e = {
            blockedOn: t,
            domEventName: n,
            eventSystemFlags: a,
            nativeEvent: c,
            targetContainers: [s]
        },
        t !== null && (t = oa(t),
        t !== null && $h(t)),
        e) : (e.eventSystemFlags |= a,
        t = e.targetContainers,
        s !== null && t.indexOf(s) === -1 && t.push(s),
        e)
    }
    function Bx(e, t, n, a, s) {
        switch (t) {
        case "focusin":
            return Un = Ql(Un, e, t, n, a, s),
            !0;
        case "dragenter":
            return qn = Ql(qn, e, t, n, a, s),
            !0;
        case "mouseover":
            return Hn = Ql(Hn, e, t, n, a, s),
            !0;
        case "pointerover":
            var c = s.pointerId;
            return Yl.set(c, Ql(Yl.get(c) || null, e, t, n, a, s)),
            !0;
        case "gotpointercapture":
            return c = s.pointerId,
            Vl.set(c, Ql(Vl.get(c) || null, e, t, n, a, s)),
            !0
        }
        return !1
    }
    function em(e) {
        var t = ra(e.target);
        if (t !== null) {
            var n = d(t);
            if (n !== null) {
                if (t = n.tag,
                t === 13) {
                    if (t = m(n),
                    t !== null) {
                        e.blockedOn = t,
                        hc(e.priority, function() {
                            Wh(n)
                        });
                        return
                    }
                } else if (t === 31) {
                    if (t = h(n),
                    t !== null) {
                        e.blockedOn = t,
                        hc(e.priority, function() {
                            Wh(n)
                        });
                        return
                    }
                } else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
                    e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
                    return
                }
            }
        }
        e.blockedOn = null
    }
    function bs(e) {
        if (e.blockedOn !== null)
            return !1;
        for (var t = e.targetContainers; 0 < t.length; ) {
            var n = su(e.nativeEvent);
            if (n === null) {
                n = e.nativeEvent;
                var a = new n.constructor(n.type,n);
                sr = a,
                n.target.dispatchEvent(a),
                sr = null
            } else
                return t = oa(n),
                t !== null && $h(t),
                e.blockedOn = n,
                !1;
            t.shift()
        }
        return !0
    }
    function tm(e, t, n) {
        bs(e) && n.delete(t)
    }
    function kx() {
        ou = !1,
        Un !== null && bs(Un) && (Un = null),
        qn !== null && bs(qn) && (qn = null),
        Hn !== null && bs(Hn) && (Hn = null),
        Yl.forEach(tm),
        Vl.forEach(tm)
    }
    function ws(e, t) {
        e.blockedOn === t && (e.blockedOn = null,
        ou || (ou = !0,
        i.unstable_scheduleCallback(i.unstable_NormalPriority, kx)))
    }
    var Ss = null;
    function nm(e) {
        Ss !== e && (Ss = e,
        i.unstable_scheduleCallback(i.unstable_NormalPriority, function() {
            Ss === e && (Ss = null);
            for (var t = 0; t < e.length; t += 3) {
                var n = e[t]
                  , a = e[t + 1]
                  , s = e[t + 2];
                if (typeof a != "function") {
                    if (ru(a || n) === null)
                        continue;
                    break
                }
                var c = oa(n);
                c !== null && (e.splice(t, 3),
                t -= 3,
                io(c, {
                    pending: !0,
                    data: s,
                    method: n.method,
                    action: a
                }, a, s))
            }
        }))
    }
    function Va(e) {
        function t(E) {
            return ws(E, e)
        }
        Un !== null && ws(Un, e),
        qn !== null && ws(qn, e),
        Hn !== null && ws(Hn, e),
        Yl.forEach(t),
        Vl.forEach(t);
        for (var n = 0; n < Bn.length; n++) {
            var a = Bn[n];
            a.blockedOn === e && (a.blockedOn = null)
        }
        for (; 0 < Bn.length && (n = Bn[0],
        n.blockedOn === null); )
            em(n),
            n.blockedOn === null && Bn.shift();
        if (n = (e.ownerDocument || e).$$reactFormReplay,
        n != null)
            for (a = 0; a < n.length; a += 3) {
                var s = n[a]
                  , c = n[a + 1]
                  , g = s[it] || null;
                if (typeof c == "function")
                    g || nm(n);
                else if (g) {
                    var v = null;
                    if (c && c.hasAttribute("formAction")) {
                        if (s = c,
                        g = c[it] || null)
                            v = g.formAction;
                        else if (ru(s) !== null)
                            continue
                    } else
                        v = g.action;
                    typeof v == "function" ? n[a + 1] = v : (n.splice(a, 3),
                    a -= 3),
                    nm(n)
                }
            }
    }
    function am() {
        function e(c) {
            c.canIntercept && c.info === "react-transition" && c.intercept({
                handler: function() {
                    return new Promise(function(g) {
                        return s = g
                    }
                    )
                },
                focusReset: "manual",
                scroll: "manual"
            })
        }
        function t() {
            s !== null && (s(),
            s = null),
            a || setTimeout(n, 20)
        }
        function n() {
            if (!a && !navigation.transition) {
                var c = navigation.currentEntry;
                c && c.url != null && navigation.navigate(c.url, {
                    state: c.getState(),
                    info: "react-transition",
                    history: "replace"
                })
            }
        }
        if (typeof navigation == "object") {
            var a = !1
              , s = null;
            return navigation.addEventListener("navigate", e),
            navigation.addEventListener("navigatesuccess", t),
            navigation.addEventListener("navigateerror", t),
            setTimeout(n, 100),
            function() {
                a = !0,
                navigation.removeEventListener("navigate", e),
                navigation.removeEventListener("navigatesuccess", t),
                navigation.removeEventListener("navigateerror", t),
                s !== null && (s(),
                s = null)
            }
        }
    }
    function uu(e) {
        this._internalRoot = e
    }
    js.prototype.render = uu.prototype.render = function(e) {
        var t = this._internalRoot;
        if (t === null)
            throw Error(u(409));
        var n = t.current
          , a = wt();
        Fh(n, a, e, t, null, null)
    }
    ,
    js.prototype.unmount = uu.prototype.unmount = function() {
        var e = this._internalRoot;
        if (e !== null) {
            this._internalRoot = null;
            var t = e.containerInfo;
            Fh(e.current, 2, null, e, null, null),
            as(),
            t[sa] = null
        }
    }
    ;
    function js(e) {
        this._internalRoot = e
    }
    js.prototype.unstable_scheduleHydration = function(e) {
        if (e) {
            var t = dc();
            e = {
                blockedOn: null,
                target: e,
                priority: t
            };
            for (var n = 0; n < Bn.length && t !== 0 && t < Bn[n].priority; n++)
                ;
            Bn.splice(n, 0, e),
            n === 0 && em(e)
        }
    }
    ;
    var lm = l.version;
    if (lm !== "19.2.4")
        throw Error(u(527, lm, "19.2.4"));
    Q.findDOMNode = function(e) {
        var t = e._reactInternals;
        if (t === void 0)
            throw typeof e.render == "function" ? Error(u(188)) : (e = Object.keys(e).join(","),
            Error(u(268, e)));
        return e = x(t),
        e = e !== null ? b(e) : null,
        e = e === null ? null : e.stateNode,
        e
    }
    ;
    var Gx = {
        bundleType: 0,
        version: "19.2.4",
        rendererPackageName: "react-dom",
        currentDispatcherRef: z,
        reconcilerVersion: "19.2.4"
    };
    if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
        var Ns = __REACT_DEVTOOLS_GLOBAL_HOOK__;
        if (!Ns.isDisabled && Ns.supportsFiber)
            try {
                Pa = Ns.inject(Gx),
                ht = Ns
            } catch {}
    }
    return Jl.createRoot = function(e, t) {
        if (!f(e))
            throw Error(u(299));
        var n = !1
          , a = ""
          , s = fd
          , c = dd
          , g = hd;
        return t != null && (t.unstable_strictMode === !0 && (n = !0),
        t.identifierPrefix !== void 0 && (a = t.identifierPrefix),
        t.onUncaughtError !== void 0 && (s = t.onUncaughtError),
        t.onCaughtError !== void 0 && (c = t.onCaughtError),
        t.onRecoverableError !== void 0 && (g = t.onRecoverableError)),
        t = Zh(e, 1, !1, null, null, n, a, null, s, c, g, am),
        e[sa] = t.current,
        Qo(e),
        new uu(t)
    }
    ,
    Jl.hydrateRoot = function(e, t, n) {
        if (!f(e))
            throw Error(u(299));
        var a = !1
          , s = ""
          , c = fd
          , g = dd
          , v = hd
          , E = null;
        return n != null && (n.unstable_strictMode === !0 && (a = !0),
        n.identifierPrefix !== void 0 && (s = n.identifierPrefix),
        n.onUncaughtError !== void 0 && (c = n.onUncaughtError),
        n.onCaughtError !== void 0 && (g = n.onCaughtError),
        n.onRecoverableError !== void 0 && (v = n.onRecoverableError),
        n.formState !== void 0 && (E = n.formState)),
        t = Zh(e, 1, !0, t, n ?? null, a, s, E, c, g, v, am),
        t.context = Kh(null),
        n = t.current,
        a = wt(),
        a = Is(a),
        s = Nn(a),
        s.callback = null,
        En(n, s, a),
        n = a,
        t.current.lanes = n,
        tl(t, n),
        Gt(t),
        e[sa] = t.current,
        Qo(e),
        new js(t)
    }
    ,
    Jl.version = "19.2.4",
    Jl
}
var ug;
function Wv() {
    if (ug)
        return Au.exports;
    ug = 1;
    function i() {
        if (!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"))
            try {
                __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(i)
            } catch (l) {
                console.error(l)
            }
    }
    return i(),
    Au.exports = $v(),
    Au.exports
}
var Iv = Wv();
var cg = "popstate";
function fg(i) {
    return typeof i == "object" && i != null && "pathname"in i && "search"in i && "hash"in i && "state"in i && "key"in i
}
function Pv(i={}) {
    function l(u, f) {
        let d = f.state?.masked
          , {pathname: m, search: h, hash: p} = d || u.location;
        return ku("", {
            pathname: m,
            search: h,
            hash: p
        }, f.state && f.state.usr || null, f.state && f.state.key || "default", d ? {
            pathname: u.location.pathname,
            search: u.location.search,
            hash: u.location.hash
        } : void 0)
    }
    function r(u, f) {
        return typeof f == "string" ? f : ai(f)
    }
    return tb(l, r, null, i)
}
function Ze(i, l) {
    if (i === !1 || i === null || typeof i > "u")
        throw new Error(l)
}
function Xt(i, l) {
    if (!i) {
        typeof console < "u" && console.warn(l);
        try {
            throw new Error(l)
        } catch {}
    }
}
function eb() {
    return Math.random().toString(36).substring(2, 10)
}
function dg(i, l) {
    return {
        usr: i.state,
        key: i.key,
        idx: l,
        masked: i.unstable_mask ? {
            pathname: i.pathname,
            search: i.search,
            hash: i.hash
        } : void 0
    }
}
function ku(i, l, r=null, u, f) {
    return {
        pathname: typeof i == "string" ? i : i.pathname,
        search: "",
        hash: "",
        ...typeof l == "string" ? li(l) : l,
        state: r,
        key: l && l.key || u || eb(),
        unstable_mask: f
    }
}
function ai({pathname: i="/", search: l="", hash: r=""}) {
    return l && l !== "?" && (i += l.charAt(0) === "?" ? l : "?" + l),
    r && r !== "#" && (i += r.charAt(0) === "#" ? r : "#" + r),
    i
}
function li(i) {
    let l = {};
    if (i) {
        let r = i.indexOf("#");
        r >= 0 && (l.hash = i.substring(r),
        i = i.substring(0, r));
        let u = i.indexOf("?");
        u >= 0 && (l.search = i.substring(u),
        i = i.substring(0, u)),
        i && (l.pathname = i)
    }
    return l
}
function tb(i, l, r, u={}) {
    let {window: f=document.defaultView, v5Compat: d=!1} = u
      , m = f.history
      , h = "POP"
      , p = null
      , x = b();
    x == null && (x = 0,
    m.replaceState({
        ...m.state,
        idx: x
    }, ""));
    function b() {
        return (m.state || {
            idx: null
        }).idx
    }
    function y() {
        h = "POP";
        let N = b()
          , M = N == null ? null : N - x;
        x = N,
        p && p({
            action: h,
            location: T.location,
            delta: M
        })
    }
    function S(N, M) {
        h = "PUSH";
        let k = fg(N) ? N : ku(T.location, N, M);
        x = b() + 1;
        let Y = dg(k, x)
          , F = T.createHref(k.unstable_mask || k);
        try {
            m.pushState(Y, "", F)
        } catch (W) {
            if (W instanceof DOMException && W.name === "DataCloneError")
                throw W;
            f.location.assign(F)
        }
        d && p && p({
            action: h,
            location: T.location,
            delta: 1
        })
    }
    function w(N, M) {
        h = "REPLACE";
        let k = fg(N) ? N : ku(T.location, N, M);
        x = b();
        let Y = dg(k, x)
          , F = T.createHref(k.unstable_mask || k);
        m.replaceState(Y, "", F),
        d && p && p({
            action: h,
            location: T.location,
            delta: 0
        })
    }
    function j(N) {
        return nb(N)
    }
    let T = {
        get action() {
            return h
        },
        get location() {
            return i(f, m)
        },
        listen(N) {
            if (p)
                throw new Error("A history only accepts one active listener");
            return f.addEventListener(cg, y),
            p = N,
            () => {
                f.removeEventListener(cg, y),
                p = null
            }
        },
        createHref(N) {
            return l(f, N)
        },
        createURL: j,
        encodeLocation(N) {
            let M = j(N);
            return {
                pathname: M.pathname,
                search: M.search,
                hash: M.hash
            }
        },
        push: S,
        replace: w,
        go(N) {
            return m.go(N)
        }
    };
    return T
}
function nb(i, l=!1) {
    let r = "http://localhost";
    typeof window < "u" && (r = window.location.origin !== "null" ? window.location.origin : window.location.href),
    Ze(r, "No window.location.(origin|href) available to create URL");
    let u = typeof i == "string" ? i : ai(i);
    return u = u.replace(/ $/, "%20"),
    !l && u.startsWith("//") && (u = r + u),
    new URL(u,r)
}
function $g(i, l, r="/") {
    return ab(i, l, r, !1)
}
function ab(i, l, r, u) {
    let f = typeof l == "string" ? li(l) : l
      , d = gn(f.pathname || "/", r);
    if (d == null)
        return null;
    let m = Wg(i);
    lb(m);
    let h = null;
    for (let p = 0; h == null && p < m.length; ++p) {
        let x = gb(d);
        h = hb(m[p], x, u)
    }
    return h
}
function Wg(i, l=[], r=[], u="", f=!1) {
    let d = (m, h, p=f, x) => {
        let b = {
            relativePath: x === void 0 ? m.path || "" : x,
            caseSensitive: m.caseSensitive === !0,
            childrenIndex: h,
            route: m
        };
        if (b.relativePath.startsWith("/")) {
            if (!b.relativePath.startsWith(u) && p)
                return;
            Ze(b.relativePath.startsWith(u), `Absolute route path "${b.relativePath}" nested under path "${u}" is not valid. An absolute child route path must start with the combined path of all its parent routes.`),
            b.relativePath = b.relativePath.slice(u.length)
        }
        let y = Qt([u, b.relativePath])
          , S = r.concat(b);
        m.children && m.children.length > 0 && (Ze(m.index !== !0, `Index routes must not have child routes. Please remove all child routes from route path "${y}".`),
        Wg(m.children, l, S, y, p)),
        !(m.path == null && !m.index) && l.push({
            path: y,
            score: fb(y, m.index),
            routesMeta: S
        })
    }
    ;
    return i.forEach( (m, h) => {
        if (m.path === "" || !m.path?.includes("?"))
            d(m, h);
        else
            for (let p of Ig(m.path))
                d(m, h, !0, p)
    }
    ),
    l
}
function Ig(i) {
    let l = i.split("/");
    if (l.length === 0)
        return [];
    let[r,...u] = l
      , f = r.endsWith("?")
      , d = r.replace(/\?$/, "");
    if (u.length === 0)
        return f ? [d, ""] : [d];
    let m = Ig(u.join("/"))
      , h = [];
    return h.push(...m.map(p => p === "" ? d : [d, p].join("/"))),
    f && h.push(...m),
    h.map(p => i.startsWith("/") && p === "" ? "/" : p)
}
function lb(i) {
    i.sort( (l, r) => l.score !== r.score ? r.score - l.score : db(l.routesMeta.map(u => u.childrenIndex), r.routesMeta.map(u => u.childrenIndex)))
}
var ib = /^:[\w-]+$/
  , sb = 3
  , rb = 2
  , ob = 1
  , ub = 10
  , cb = -2
  , hg = i => i === "*";
function fb(i, l) {
    let r = i.split("/")
      , u = r.length;
    return r.some(hg) && (u += cb),
    l && (u += rb),
    r.filter(f => !hg(f)).reduce( (f, d) => f + (ib.test(d) ? sb : d === "" ? ob : ub), u)
}
function db(i, l) {
    return i.length === l.length && i.slice(0, -1).every( (u, f) => u === l[f]) ? i[i.length - 1] - l[l.length - 1] : 0
}
function hb(i, l, r=!1) {
    let {routesMeta: u} = i
      , f = {}
      , d = "/"
      , m = [];
    for (let h = 0; h < u.length; ++h) {
        let p = u[h]
          , x = h === u.length - 1
          , b = d === "/" ? l : l.slice(d.length) || "/"
          , y = Bs({
            path: p.relativePath,
            caseSensitive: p.caseSensitive,
            end: x
        }, b)
          , S = p.route;
        if (!y && x && r && !u[u.length - 1].route.index && (y = Bs({
            path: p.relativePath,
            caseSensitive: p.caseSensitive,
            end: !1
        }, b)),
        !y)
            return null;
        Object.assign(f, y.params),
        m.push({
            params: f,
            pathname: Qt([d, y.pathname]),
            pathnameBase: vb(Qt([d, y.pathnameBase])),
            route: S
        }),
        y.pathnameBase !== "/" && (d = Qt([d, y.pathnameBase]))
    }
    return m
}
function Bs(i, l) {
    typeof i == "string" && (i = {
        path: i,
        caseSensitive: !1,
        end: !0
    });
    let[r,u] = mb(i.path, i.caseSensitive, i.end)
      , f = l.match(r);
    if (!f)
        return null;
    let d = f[0]
      , m = d.replace(/(.)\/+$/, "$1")
      , h = f.slice(1);
    return {
        params: u.reduce( (x, {paramName: b, isOptional: y}, S) => {
            if (b === "*") {
                let j = h[S] || "";
                m = d.slice(0, d.length - j.length).replace(/(.)\/+$/, "$1")
            }
            const w = h[S];
            return y && !w ? x[b] = void 0 : x[b] = (w || "").replace(/%2F/g, "/"),
            x
        }
        , {}),
        pathname: d,
        pathnameBase: m,
        pattern: i
    }
}
function mb(i, l=!1, r=!0) {
    Xt(i === "*" || !i.endsWith("*") || i.endsWith("/*"), `Route path "${i}" will be treated as if it were "${i.replace(/\*$/, "/*")}" because the \`*\` character must always follow a \`/\` in the pattern. To get rid of this warning, please change the route path to "${i.replace(/\*$/, "/*")}".`);
    let u = []
      , f = "^" + i.replace(/\/*\*?$/, "").replace(/^\/*/, "/").replace(/[\\.*+^${}|()[\]]/g, "\\$&").replace(/\/:([\w-]+)(\?)?/g, (m, h, p, x, b) => {
        if (u.push({
            paramName: h,
            isOptional: p != null
        }),
        p) {
            let y = b.charAt(x + m.length);
            return y && y !== "/" ? "/([^\\/]*)" : "(?:/([^\\/]*))?"
        }
        return "/([^\\/]+)"
    }
    ).replace(/\/([\w-]+)\?(\/|$)/g, "(/$1)?$2");
    return i.endsWith("*") ? (u.push({
        paramName: "*"
    }),
    f += i === "*" || i === "/*" ? "(.*)$" : "(?:\\/(.+)|\\/*)$") : r ? f += "\\/*$" : i !== "" && i !== "/" && (f += "(?:(?=\\/|$))"),
    [new RegExp(f,l ? void 0 : "i"), u]
}
function gb(i) {
    try {
        return i.split("/").map(l => decodeURIComponent(l).replace(/\//g, "%2F")).join("/")
    } catch (l) {
        return Xt(!1, `The URL path "${i}" could not be decoded because it is a malformed URL segment. This is probably due to a bad percent encoding (${l}).`),
        i
    }
}
function gn(i, l) {
    if (l === "/")
        return i;
    if (!i.toLowerCase().startsWith(l.toLowerCase()))
        return null;
    let r = l.endsWith("/") ? l.length - 1 : l.length
      , u = i.charAt(r);
    return u && u !== "/" ? null : i.slice(r) || "/"
}
var pb = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
function xb(i, l="/") {
    let {pathname: r, search: u="", hash: f=""} = typeof i == "string" ? li(i) : i, d;
    return r ? (r = r.replace(/\/\/+/g, "/"),
    r.startsWith("/") ? d = mg(r.substring(1), "/") : d = mg(r, l)) : d = l,
    {
        pathname: d,
        search: bb(u),
        hash: wb(f)
    }
}
function mg(i, l) {
    let r = l.replace(/\/+$/, "").split("/");
    return i.split("/").forEach(f => {
        f === ".." ? r.length > 1 && r.pop() : f !== "." && r.push(f)
    }
    ),
    r.length > 1 ? r.join("/") : "/"
}
function Mu(i, l, r, u) {
    return `Cannot include a '${i}' character in a manually specified \`to.${l}\` field [${JSON.stringify(u)}].  Please separate it out to the \`to.${r}\` field. Alternatively you may provide the full path as a string in <Link to="..."> and the router will parse it for you.`
}
function yb(i) {
    return i.filter( (l, r) => r === 0 || l.route.path && l.route.path.length > 0)
}
function Pg(i) {
    let l = yb(i);
    return l.map( (r, u) => u === l.length - 1 ? r.pathname : r.pathnameBase)
}
function Wu(i, l, r, u=!1) {
    let f;
    typeof i == "string" ? f = li(i) : (f = {
        ...i
    },
    Ze(!f.pathname || !f.pathname.includes("?"), Mu("?", "pathname", "search", f)),
    Ze(!f.pathname || !f.pathname.includes("#"), Mu("#", "pathname", "hash", f)),
    Ze(!f.search || !f.search.includes("#"), Mu("#", "search", "hash", f)));
    let d = i === "" || f.pathname === "", m = d ? "/" : f.pathname, h;
    if (m == null)
        h = r;
    else {
        let y = l.length - 1;
        if (!u && m.startsWith("..")) {
            let S = m.split("/");
            for (; S[0] === ".."; )
                S.shift(),
                y -= 1;
            f.pathname = S.join("/")
        }
        h = y >= 0 ? l[y] : "/"
    }
    let p = xb(f, h)
      , x = m && m !== "/" && m.endsWith("/")
      , b = (d || m === ".") && r.endsWith("/");
    return !p.pathname.endsWith("/") && (x || b) && (p.pathname += "/"),
    p
}
var Qt = i => i.join("/").replace(/\/\/+/g, "/")
  , vb = i => i.replace(/\/+$/, "").replace(/^\/*/, "/")
  , bb = i => !i || i === "?" ? "" : i.startsWith("?") ? i : "?" + i
  , wb = i => !i || i === "#" ? "" : i.startsWith("#") ? i : "#" + i
  , Sb = class {
    constructor(i, l, r, u=!1) {
        this.status = i,
        this.statusText = l || "",
        this.internal = u,
        r instanceof Error ? (this.data = r.toString(),
        this.error = r) : this.data = r
    }
}
;
function jb(i) {
    return i != null && typeof i.status == "number" && typeof i.statusText == "string" && typeof i.internal == "boolean" && "data"in i
}
function Nb(i) {
    return i.map(l => l.route.path).filter(Boolean).join("/").replace(/\/\/*/g, "/") || "/"
}
var ep = typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u";
function tp(i, l) {
    let r = i;
    if (typeof r != "string" || !pb.test(r))
        return {
            absoluteURL: void 0,
            isExternal: !1,
            to: r
        };
    let u = r
      , f = !1;
    if (ep)
        try {
            let d = new URL(window.location.href)
              , m = r.startsWith("//") ? new URL(d.protocol + r) : new URL(r)
              , h = gn(m.pathname, l);
            m.origin === d.origin && h != null ? r = h + m.search + m.hash : f = !0
        } catch {
            Xt(!1, `<Link to="${r}"> contains an invalid URL which will probably break when clicked - please update to a valid URL path.`)
        }
    return {
        absoluteURL: u,
        isExternal: f,
        to: r
    }
}
Object.getOwnPropertyNames(Object.prototype).sort().join("\0");
var np = ["POST", "PUT", "PATCH", "DELETE"];
new Set(np);
var Eb = ["GET", ...np];
new Set(Eb);
var Wa = U.createContext(null);
Wa.displayName = "DataRouter";
var Ys = U.createContext(null);
Ys.displayName = "DataRouterState";
var Cb = U.createContext(!1)
  , ap = U.createContext({
    isTransitioning: !1
});
ap.displayName = "ViewTransition";
var _b = U.createContext(new Map);
_b.displayName = "Fetchers";
var Tb = U.createContext(null);
Tb.displayName = "Await";
var Lt = U.createContext(null);
Lt.displayName = "Navigation";
var Vs = U.createContext(null);
Vs.displayName = "Location";
var Zt = U.createContext({
    outlet: null,
    matches: [],
    isDataRoute: !1
});
Zt.displayName = "Route";
var Iu = U.createContext(null);
Iu.displayName = "RouteError";
var lp = "REACT_ROUTER_ERROR"
  , Ab = "REDIRECT"
  , Ob = "ROUTE_ERROR_RESPONSE";
function Rb(i) {
    if (i.startsWith(`${lp}:${Ab}:{`))
        try {
            let l = JSON.parse(i.slice(28));
            if (typeof l == "object" && l && typeof l.status == "number" && typeof l.statusText == "string" && typeof l.location == "string" && typeof l.reloadDocument == "boolean" && typeof l.replace == "boolean")
                return l
        } catch {}
}
function Lb(i) {
    if (i.startsWith(`${lp}:${Ob}:{`))
        try {
            let l = JSON.parse(i.slice(40));
            if (typeof l == "object" && l && typeof l.status == "number" && typeof l.statusText == "string")
                return new Sb(l.status,l.statusText,l.data)
        } catch {}
}
function Mb(i, {relative: l}={}) {
    Ze(ii(), "useHref() may be used only in the context of a <Router> component.");
    let {basename: r, navigator: u} = U.useContext(Lt)
      , {hash: f, pathname: d, search: m} = si(i, {
        relative: l
    })
      , h = d;
    return r !== "/" && (h = d === "/" ? r : Qt([r, d])),
    u.createHref({
        pathname: h,
        search: m,
        hash: f
    })
}
function ii() {
    return U.useContext(Vs) != null
}
function Kt() {
    return Ze(ii(), "useLocation() may be used only in the context of a <Router> component."),
    U.useContext(Vs).location
}
var ip = "You should call navigate() in a React.useEffect(), not when your component is first rendered.";
function sp(i) {
    U.useContext(Lt).static || U.useLayoutEffect(i)
}
function rp() {
    let {isDataRoute: i} = U.useContext(Zt);
    return i ? Kb() : Db()
}
function Db() {
    Ze(ii(), "useNavigate() may be used only in the context of a <Router> component.");
    let i = U.useContext(Wa)
      , {basename: l, navigator: r} = U.useContext(Lt)
      , {matches: u} = U.useContext(Zt)
      , {pathname: f} = Kt()
      , d = JSON.stringify(Pg(u))
      , m = U.useRef(!1);
    return sp( () => {
        m.current = !0
    }
    ),
    U.useCallback( (p, x={}) => {
        if (Xt(m.current, ip),
        !m.current)
            return;
        if (typeof p == "number") {
            r.go(p);
            return
        }
        let b = Wu(p, JSON.parse(d), f, x.relative === "path");
        i == null && l !== "/" && (b.pathname = b.pathname === "/" ? l : Qt([l, b.pathname])),
        (x.replace ? r.replace : r.push)(b, x.state, x)
    }
    , [l, r, d, f, i])
}
U.createContext(null);
function zb() {
    let {matches: i} = U.useContext(Zt)
      , l = i[i.length - 1];
    return l ? l.params : {}
}
function si(i, {relative: l}={}) {
    let {matches: r} = U.useContext(Zt)
      , {pathname: u} = Kt()
      , f = JSON.stringify(Pg(r));
    return U.useMemo( () => Wu(i, JSON.parse(f), u, l === "path"), [i, f, u, l])
}
function Ub(i, l) {
    return op(i)
}
function op(i, l, r) {
    Ze(ii(), "useRoutes() may be used only in the context of a <Router> component.");
    let {navigator: u} = U.useContext(Lt)
      , {matches: f} = U.useContext(Zt)
      , d = f[f.length - 1]
      , m = d ? d.params : {}
      , h = d ? d.pathname : "/"
      , p = d ? d.pathnameBase : "/"
      , x = d && d.route;
    {
        let N = x && x.path || "";
        cp(h, !x || N.endsWith("*") || N.endsWith("*?"), `You rendered descendant <Routes> (or called \`useRoutes()\`) at "${h}" (under <Route path="${N}">) but the parent route path has no trailing "*". This means if you navigate deeper, the parent won't match anymore and therefore the child routes will never render.

Please change the parent <Route path="${N}"> to <Route path="${N === "/" ? "*" : `${N}/*`}">.`)
    }
    let b = Kt(), y;
    y = b;
    let S = y.pathname || "/"
      , w = S;
    if (p !== "/") {
        let N = p.replace(/^\//, "").split("/");
        w = "/" + S.replace(/^\//, "").split("/").slice(N.length).join("/")
    }
    let j = $g(i, {
        pathname: w
    });
    return Xt(x || j != null, `No routes matched location "${y.pathname}${y.search}${y.hash}" `),
    Xt(j == null || j[j.length - 1].route.element !== void 0 || j[j.length - 1].route.Component !== void 0 || j[j.length - 1].route.lazy !== void 0, `Matched leaf route at location "${y.pathname}${y.search}${y.hash}" does not have an element or Component. This means it will render an <Outlet /> with a null value by default resulting in an "empty" page.`),
    Gb(j && j.map(N => Object.assign({}, N, {
        params: Object.assign({}, m, N.params),
        pathname: Qt([p, u.encodeLocation ? u.encodeLocation(N.pathname.replace(/\?/g, "%3F").replace(/#/g, "%23")).pathname : N.pathname]),
        pathnameBase: N.pathnameBase === "/" ? p : Qt([p, u.encodeLocation ? u.encodeLocation(N.pathnameBase.replace(/\?/g, "%3F").replace(/#/g, "%23")).pathname : N.pathnameBase])
    })), f, r)
}
function qb() {
    let i = Zb()
      , l = jb(i) ? `${i.status} ${i.statusText}` : i instanceof Error ? i.message : JSON.stringify(i)
      , r = i instanceof Error ? i.stack : null
      , u = "rgba(200,200,200, 0.5)"
      , f = {
        padding: "0.5rem",
        backgroundColor: u
    }
      , d = {
        padding: "2px 4px",
        backgroundColor: u
    }
      , m = null;
    return console.error("Error handled by React Router default ErrorBoundary:", i),
    m = U.createElement(U.Fragment, null, U.createElement("p", null, "💿 Hey developer 👋"), U.createElement("p", null, "You can provide a way better UX than this when your app throws errors by providing your own ", U.createElement("code", {
        style: d
    }, "ErrorBoundary"), " or", " ", U.createElement("code", {
        style: d
    }, "errorElement"), " prop on your route.")),
    U.createElement(U.Fragment, null, U.createElement("h2", null, "Unexpected Application Error!"), U.createElement("h3", {
        style: {
            fontStyle: "italic"
        }
    }, l), r ? U.createElement("pre", {
        style: f
    }, r) : null, m)
}
var Hb = U.createElement(qb, null)
  , up = class extends U.Component {
    constructor(i) {
        super(i),
        this.state = {
            location: i.location,
            revalidation: i.revalidation,
            error: i.error
        }
    }
    static getDerivedStateFromError(i) {
        return {
            error: i
        }
    }
    static getDerivedStateFromProps(i, l) {
        return l.location !== i.location || l.revalidation !== "idle" && i.revalidation === "idle" ? {
            error: i.error,
            location: i.location,
            revalidation: i.revalidation
        } : {
            error: i.error !== void 0 ? i.error : l.error,
            location: l.location,
            revalidation: i.revalidation || l.revalidation
        }
    }
    componentDidCatch(i, l) {
        this.props.onError ? this.props.onError(i, l) : console.error("React Router caught the following error during render", i)
    }
    render() {
        let i = this.state.error;
        if (this.context && typeof i == "object" && i && "digest"in i && typeof i.digest == "string") {
            const r = Lb(i.digest);
            r && (i = r)
        }
        let l = i !== void 0 ? U.createElement(Zt.Provider, {
            value: this.props.routeContext
        }, U.createElement(Iu.Provider, {
            value: i,
            children: this.props.component
        })) : this.props.children;
        return this.context ? U.createElement(Bb, {
            error: i
        }, l) : l
    }
}
;
up.contextType = Cb;
var Du = new WeakMap;
function Bb({children: i, error: l}) {
    let {basename: r} = U.useContext(Lt);
    if (typeof l == "object" && l && "digest"in l && typeof l.digest == "string") {
        let u = Rb(l.digest);
        if (u) {
            let f = Du.get(l);
            if (f)
                throw f;
            let d = tp(u.location, r);
            if (ep && !Du.get(l))
                if (d.isExternal || u.reloadDocument)
                    window.location.href = d.absoluteURL || d.to;
                else {
                    const m = Promise.resolve().then( () => window.__reactRouterDataRouter.navigate(d.to, {
                        replace: u.replace
                    }));
                    throw Du.set(l, m),
                    m
                }
            return U.createElement("meta", {
                httpEquiv: "refresh",
                content: `0;url=${d.absoluteURL || d.to}`
            })
        }
    }
    return i
}
function kb({routeContext: i, match: l, children: r}) {
    let u = U.useContext(Wa);
    return u && u.static && u.staticContext && (l.route.errorElement || l.route.ErrorBoundary) && (u.staticContext._deepestRenderedBoundaryId = l.route.id),
    U.createElement(Zt.Provider, {
        value: i
    }, r)
}
function Gb(i, l=[], r) {
    let u = r?.state;
    if (i == null) {
        if (!u)
            return null;
        if (u.errors)
            i = u.matches;
        else if (l.length === 0 && !u.initialized && u.matches.length > 0)
            i = u.matches;
        else
            return null
    }
    let f = i
      , d = u?.errors;
    if (d != null) {
        let b = f.findIndex(y => y.route.id && d?.[y.route.id] !== void 0);
        Ze(b >= 0, `Could not find a matching route for errors on route IDs: ${Object.keys(d).join(",")}`),
        f = f.slice(0, Math.min(f.length, b + 1))
    }
    let m = !1
      , h = -1;
    if (r && u) {
        m = u.renderFallback;
        for (let b = 0; b < f.length; b++) {
            let y = f[b];
            if ((y.route.HydrateFallback || y.route.hydrateFallbackElement) && (h = b),
            y.route.id) {
                let {loaderData: S, errors: w} = u
                  , j = y.route.loader && !S.hasOwnProperty(y.route.id) && (!w || w[y.route.id] === void 0);
                if (y.route.lazy || j) {
                    r.isStatic && (m = !0),
                    h >= 0 ? f = f.slice(0, h + 1) : f = [f[0]];
                    break
                }
            }
        }
    }
    let p = r?.onError
      , x = u && p ? (b, y) => {
        p(b, {
            location: u.location,
            params: u.matches?.[0]?.params ?? {},
            unstable_pattern: Nb(u.matches),
            errorInfo: y
        })
    }
    : void 0;
    return f.reduceRight( (b, y, S) => {
        let w, j = !1, T = null, N = null;
        u && (w = d && y.route.id ? d[y.route.id] : void 0,
        T = y.route.errorElement || Hb,
        m && (h < 0 && S === 0 ? (cp("route-fallback", !1, "No `HydrateFallback` element provided to render during initial hydration"),
        j = !0,
        N = null) : h === S && (j = !0,
        N = y.route.hydrateFallbackElement || null)));
        let M = l.concat(f.slice(0, S + 1))
          , k = () => {
            let Y;
            return w ? Y = T : j ? Y = N : y.route.Component ? Y = U.createElement(y.route.Component, null) : y.route.element ? Y = y.route.element : Y = b,
            U.createElement(kb, {
                match: y,
                routeContext: {
                    outlet: b,
                    matches: M,
                    isDataRoute: u != null
                },
                children: Y
            })
        }
        ;
        return u && (y.route.ErrorBoundary || y.route.errorElement || S === 0) ? U.createElement(up, {
            location: u.location,
            revalidation: u.revalidation,
            component: T,
            error: w,
            children: k(),
            routeContext: {
                outlet: null,
                matches: M,
                isDataRoute: !0
            },
            onError: x
        }) : k()
    }
    , null)
}
function Pu(i) {
    return `${i} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`
}
function Yb(i) {
    let l = U.useContext(Wa);
    return Ze(l, Pu(i)),
    l
}
function Vb(i) {
    let l = U.useContext(Ys);
    return Ze(l, Pu(i)),
    l
}
function Qb(i) {
    let l = U.useContext(Zt);
    return Ze(l, Pu(i)),
    l
}
function ec(i) {
    let l = Qb(i)
      , r = l.matches[l.matches.length - 1];
    return Ze(r.route.id, `${i} can only be used on routes that contain a unique "id"`),
    r.route.id
}
function Xb() {
    return ec("useRouteId")
}
function Zb() {
    let i = U.useContext(Iu)
      , l = Vb("useRouteError")
      , r = ec("useRouteError");
    return i !== void 0 ? i : l.errors?.[r]
}
function Kb() {
    let {router: i} = Yb("useNavigate")
      , l = ec("useNavigate")
      , r = U.useRef(!1);
    return sp( () => {
        r.current = !0
    }
    ),
    U.useCallback(async (f, d={}) => {
        Xt(r.current, ip),
        r.current && (typeof f == "number" ? await i.navigate(f) : await i.navigate(f, {
            fromRouteId: l,
            ...d
        }))
    }
    , [i, l])
}
var gg = {};
function cp(i, l, r) {
    !l && !gg[i] && (gg[i] = !0,
    Xt(!1, r))
}
U.memo(Fb);
function Fb({routes: i, future: l, state: r, isStatic: u, onError: f}) {
    return op(i, void 0, {
        state: r,
        isStatic: u,
        onError: f
    })
}
function Jb({basename: i="/", children: l=null, location: r, navigationType: u="POP", navigator: f, static: d=!1, unstable_useTransitions: m}) {
    Ze(!ii(), "You cannot render a <Router> inside another <Router>. You should never have more than one in your app.");
    let h = i.replace(/^\/*/, "/")
      , p = U.useMemo( () => ({
        basename: h,
        navigator: f,
        static: d,
        unstable_useTransitions: m,
        future: {}
    }), [h, f, d, m]);
    typeof r == "string" && (r = li(r));
    let {pathname: x="/", search: b="", hash: y="", state: S=null, key: w="default", unstable_mask: j} = r
      , T = U.useMemo( () => {
        let N = gn(x, h);
        return N == null ? null : {
            location: {
                pathname: N,
                search: b,
                hash: y,
                state: S,
                key: w,
                unstable_mask: j
            },
            navigationType: u
        }
    }
    , [h, x, b, y, S, w, u, j]);
    return Xt(T != null, `<Router basename="${h}"> is not able to match the URL "${x}${b}${y}" because it does not start with the basename, so the <Router> won't render anything.`),
    T == null ? null : U.createElement(Lt.Provider, {
        value: p
    }, U.createElement(Vs.Provider, {
        children: l,
        value: T
    }))
}
var Ms = "get"
  , Ds = "application/x-www-form-urlencoded";
function Qs(i) {
    return typeof HTMLElement < "u" && i instanceof HTMLElement
}
function $b(i) {
    return Qs(i) && i.tagName.toLowerCase() === "button"
}
function Wb(i) {
    return Qs(i) && i.tagName.toLowerCase() === "form"
}
function Ib(i) {
    return Qs(i) && i.tagName.toLowerCase() === "input"
}
function Pb(i) {
    return !!(i.metaKey || i.altKey || i.ctrlKey || i.shiftKey)
}
function e2(i, l) {
    return i.button === 0 && (!l || l === "_self") && !Pb(i)
}
var Rs = null;
function t2() {
    if (Rs === null)
        try {
            new FormData(document.createElement("form"),0),
            Rs = !1
        } catch {
            Rs = !0
        }
    return Rs
}
var n2 = new Set(["application/x-www-form-urlencoded", "multipart/form-data", "text/plain"]);
function zu(i) {
    return i != null && !n2.has(i) ? (Xt(!1, `"${i}" is not a valid \`encType\` for \`<Form>\`/\`<fetcher.Form>\` and will default to "${Ds}"`),
    null) : i
}
function a2(i, l) {
    let r, u, f, d, m;
    if (Wb(i)) {
        let h = i.getAttribute("action");
        u = h ? gn(h, l) : null,
        r = i.getAttribute("method") || Ms,
        f = zu(i.getAttribute("enctype")) || Ds,
        d = new FormData(i)
    } else if ($b(i) || Ib(i) && (i.type === "submit" || i.type === "image")) {
        let h = i.form;
        if (h == null)
            throw new Error('Cannot submit a <button> or <input type="submit"> without a <form>');
        let p = i.getAttribute("formaction") || h.getAttribute("action");
        if (u = p ? gn(p, l) : null,
        r = i.getAttribute("formmethod") || h.getAttribute("method") || Ms,
        f = zu(i.getAttribute("formenctype")) || zu(h.getAttribute("enctype")) || Ds,
        d = new FormData(h,i),
        !t2()) {
            let {name: x, type: b, value: y} = i;
            if (b === "image") {
                let S = x ? `${x}.` : "";
                d.append(`${S}x`, "0"),
                d.append(`${S}y`, "0")
            } else
                x && d.append(x, y)
        }
    } else {
        if (Qs(i))
            throw new Error('Cannot submit element that is not <form>, <button>, or <input type="submit|image">');
        r = Ms,
        u = null,
        f = Ds,
        m = i
    }
    return d && f === "text/plain" && (m = d,
    d = void 0),
    {
        action: u,
        method: r.toLowerCase(),
        encType: f,
        formData: d,
        body: m
    }
}
Object.getOwnPropertyNames(Object.prototype).sort().join("\0");
function tc(i, l) {
    if (i === !1 || i === null || typeof i > "u")
        throw new Error(l)
}
function l2(i, l, r, u) {
    let f = typeof i == "string" ? new URL(i,typeof window > "u" ? "server://singlefetch/" : window.location.origin) : i;
    return r ? f.pathname.endsWith("/") ? f.pathname = `${f.pathname}_.${u}` : f.pathname = `${f.pathname}.${u}` : f.pathname === "/" ? f.pathname = `_root.${u}` : l && gn(f.pathname, l) === "/" ? f.pathname = `${l.replace(/\/$/, "")}/_root.${u}` : f.pathname = `${f.pathname.replace(/\/$/, "")}.${u}`,
    f
}
async function i2(i, l) {
    if (i.id in l)
        return l[i.id];
    try {
        let r = await import(i.module);
        return l[i.id] = r,
        r
    } catch (r) {
        return console.error(`Error loading route module \`${i.module}\`, reloading page...`),
        console.error(r),
        window.__reactRouterContext && window.__reactRouterContext.isSpaMode,
        window.location.reload(),
        new Promise( () => {}
        )
    }
}
function s2(i) {
    return i == null ? !1 : i.href == null ? i.rel === "preload" && typeof i.imageSrcSet == "string" && typeof i.imageSizes == "string" : typeof i.rel == "string" && typeof i.href == "string"
}
async function r2(i, l, r) {
    let u = await Promise.all(i.map(async f => {
        let d = l.routes[f.route.id];
        if (d) {
            let m = await i2(d, r);
            return m.links ? m.links() : []
        }
        return []
    }
    ));
    return f2(u.flat(1).filter(s2).filter(f => f.rel === "stylesheet" || f.rel === "preload").map(f => f.rel === "stylesheet" ? {
        ...f,
        rel: "prefetch",
        as: "style"
    } : {
        ...f,
        rel: "prefetch"
    }))
}
function pg(i, l, r, u, f, d) {
    let m = (p, x) => r[x] ? p.route.id !== r[x].route.id : !0
      , h = (p, x) => r[x].pathname !== p.pathname || r[x].route.path?.endsWith("*") && r[x].params["*"] !== p.params["*"];
    return d === "assets" ? l.filter( (p, x) => m(p, x) || h(p, x)) : d === "data" ? l.filter( (p, x) => {
        let b = u.routes[p.route.id];
        if (!b || !b.hasLoader)
            return !1;
        if (m(p, x) || h(p, x))
            return !0;
        if (p.route.shouldRevalidate) {
            let y = p.route.shouldRevalidate({
                currentUrl: new URL(f.pathname + f.search + f.hash,window.origin),
                currentParams: r[0]?.params || {},
                nextUrl: new URL(i,window.origin),
                nextParams: p.params,
                defaultShouldRevalidate: !0
            });
            if (typeof y == "boolean")
                return y
        }
        return !0
    }
    ) : []
}
function o2(i, l, {includeHydrateFallback: r}={}) {
    return u2(i.map(u => {
        let f = l.routes[u.route.id];
        if (!f)
            return [];
        let d = [f.module];
        return f.clientActionModule && (d = d.concat(f.clientActionModule)),
        f.clientLoaderModule && (d = d.concat(f.clientLoaderModule)),
        r && f.hydrateFallbackModule && (d = d.concat(f.hydrateFallbackModule)),
        f.imports && (d = d.concat(f.imports)),
        d
    }
    ).flat(1))
}
function u2(i) {
    return [...new Set(i)]
}
function c2(i) {
    let l = {}
      , r = Object.keys(i).sort();
    for (let u of r)
        l[u] = i[u];
    return l
}
function f2(i, l) {
    let r = new Set;
    return new Set(l),
    i.reduce( (u, f) => {
        let d = JSON.stringify(c2(f));
        return r.has(d) || (r.add(d),
        u.push({
            key: d,
            link: f
        })),
        u
    }
    , [])
}
function fp() {
    let i = U.useContext(Wa);
    return tc(i, "You must render this element inside a <DataRouterContext.Provider> element"),
    i
}
function d2() {
    let i = U.useContext(Ys);
    return tc(i, "You must render this element inside a <DataRouterStateContext.Provider> element"),
    i
}
var nc = U.createContext(void 0);
nc.displayName = "FrameworkContext";
function dp() {
    let i = U.useContext(nc);
    return tc(i, "You must render this element inside a <HydratedRouter> element"),
    i
}
function h2(i, l) {
    let r = U.useContext(nc)
      , [u,f] = U.useState(!1)
      , [d,m] = U.useState(!1)
      , {onFocus: h, onBlur: p, onMouseEnter: x, onMouseLeave: b, onTouchStart: y} = l
      , S = U.useRef(null);
    U.useEffect( () => {
        if (i === "render" && m(!0),
        i === "viewport") {
            let T = M => {
                M.forEach(k => {
                    m(k.isIntersecting)
                }
                )
            }
              , N = new IntersectionObserver(T,{
                threshold: .5
            });
            return S.current && N.observe(S.current),
            () => {
                N.disconnect()
            }
        }
    }
    , [i]),
    U.useEffect( () => {
        if (u) {
            let T = setTimeout( () => {
                m(!0)
            }
            , 100);
            return () => {
                clearTimeout(T)
            }
        }
    }
    , [u]);
    let w = () => {
        f(!0)
    }
      , j = () => {
        f(!1),
        m(!1)
    }
    ;
    return r ? i !== "intent" ? [d, S, {}] : [d, S, {
        onFocus: $l(h, w),
        onBlur: $l(p, j),
        onMouseEnter: $l(x, w),
        onMouseLeave: $l(b, j),
        onTouchStart: $l(y, w)
    }] : [!1, S, {}]
}
function $l(i, l) {
    return r => {
        i && i(r),
        r.defaultPrevented || l(r)
    }
}
function m2({page: i, ...l}) {
    let {router: r} = fp()
      , u = U.useMemo( () => $g(r.routes, i, r.basename), [r.routes, i, r.basename]);
    return u ? U.createElement(p2, {
        page: i,
        matches: u,
        ...l
    }) : null
}
function g2(i) {
    let {manifest: l, routeModules: r} = dp()
      , [u,f] = U.useState([]);
    return U.useEffect( () => {
        let d = !1;
        return r2(i, l, r).then(m => {
            d || f(m)
        }
        ),
        () => {
            d = !0
        }
    }
    , [i, l, r]),
    u
}
function p2({page: i, matches: l, ...r}) {
    let u = Kt()
      , {future: f, manifest: d, routeModules: m} = dp()
      , {basename: h} = fp()
      , {loaderData: p, matches: x} = d2()
      , b = U.useMemo( () => pg(i, l, x, d, u, "data"), [i, l, x, d, u])
      , y = U.useMemo( () => pg(i, l, x, d, u, "assets"), [i, l, x, d, u])
      , S = U.useMemo( () => {
        if (i === u.pathname + u.search + u.hash)
            return [];
        let T = new Set
          , N = !1;
        if (l.forEach(k => {
            let Y = d.routes[k.route.id];
            !Y || !Y.hasLoader || (!b.some(F => F.route.id === k.route.id) && k.route.id in p && m[k.route.id]?.shouldRevalidate || Y.hasClientLoader ? N = !0 : T.add(k.route.id))
        }
        ),
        T.size === 0)
            return [];
        let M = l2(i, h, f.unstable_trailingSlashAwareDataRequests, "data");
        return N && T.size > 0 && M.searchParams.set("_routes", l.filter(k => T.has(k.route.id)).map(k => k.route.id).join(",")),
        [M.pathname + M.search]
    }
    , [h, f.unstable_trailingSlashAwareDataRequests, p, u, d, b, l, i, m])
      , w = U.useMemo( () => o2(y, d), [y, d])
      , j = g2(y);
    return U.createElement(U.Fragment, null, S.map(T => U.createElement("link", {
        key: T,
        rel: "prefetch",
        as: "fetch",
        href: T,
        ...r
    })), w.map(T => U.createElement("link", {
        key: T,
        rel: "modulepreload",
        href: T,
        ...r
    })), j.map( ({key: T, link: N}) => U.createElement("link", {
        key: T,
        nonce: r.nonce,
        ...N,
        crossOrigin: N.crossOrigin ?? r.crossOrigin
    })))
}
function x2(...i) {
    return l => {
        i.forEach(r => {
            typeof r == "function" ? r(l) : r != null && (r.current = l)
        }
        )
    }
}
var y2 = typeof window < "u" && typeof window.document < "u" && typeof window.document.createElement < "u";
try {
    y2 && (window.__reactRouterVersion = "7.13.1")
} catch {}
function v2({basename: i, children: l, unstable_useTransitions: r, window: u}) {
    let f = U.useRef();
    f.current == null && (f.current = Pv({
        window: u,
        v5Compat: !0
    }));
    let d = f.current
      , [m,h] = U.useState({
        action: d.action,
        location: d.location
    })
      , p = U.useCallback(x => {
        r === !1 ? h(x) : U.startTransition( () => h(x))
    }
    , [r]);
    return U.useLayoutEffect( () => d.listen(p), [d, p]),
    U.createElement(Jb, {
        basename: i,
        children: l,
        location: m.location,
        navigationType: m.action,
        navigator: d,
        unstable_useTransitions: r
    })
}
var hp = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i
  , ge = U.forwardRef(function({onClick: l, discover: r="render", prefetch: u="none", relative: f, reloadDocument: d, replace: m, unstable_mask: h, state: p, target: x, to: b, preventScrollReset: y, viewTransition: S, unstable_defaultShouldRevalidate: w, ...j}, T) {
    let {basename: N, navigator: M, unstable_useTransitions: k} = U.useContext(Lt)
      , Y = typeof b == "string" && hp.test(b)
      , F = tp(b, N);
    b = F.to;
    let W = Mb(b, {
        relative: f
    })
      , oe = Kt()
      , I = null;
    if (h) {
        let fe = Wu(h, [], oe.unstable_mask ? oe.unstable_mask.pathname : "/", !0);
        N !== "/" && (fe.pathname = fe.pathname === "/" ? N : Qt([N, fe.pathname])),
        I = M.createHref(fe)
    }
    let[ye,Ce,V] = h2(u, j)
      , X = j2(b, {
        replace: m,
        unstable_mask: h,
        state: p,
        target: x,
        preventScrollReset: y,
        relative: f,
        viewTransition: S,
        unstable_defaultShouldRevalidate: w,
        unstable_useTransitions: k
    });
    function K(fe) {
        l && l(fe),
        fe.defaultPrevented || X(fe)
    }
    let ne = !(F.isExternal || d)
      , ue = U.createElement("a", {
        ...j,
        ...V,
        href: (ne ? I : void 0) || F.absoluteURL || W,
        onClick: ne ? K : l,
        ref: x2(T, Ce),
        target: x,
        "data-discover": !Y && r === "render" ? "true" : void 0
    });
    return ye && !Y ? U.createElement(U.Fragment, null, ue, U.createElement(m2, {
        page: W
    })) : ue
});
ge.displayName = "Link";
var b2 = U.forwardRef(function({"aria-current": l="page", caseSensitive: r=!1, className: u="", end: f=!1, style: d, to: m, viewTransition: h, children: p, ...x}, b) {
    let y = si(m, {
        relative: x.relative
    })
      , S = Kt()
      , w = U.useContext(Ys)
      , {navigator: j, basename: T} = U.useContext(Lt)
      , N = w != null && T2(y) && h === !0
      , M = j.encodeLocation ? j.encodeLocation(y).pathname : y.pathname
      , k = S.pathname
      , Y = w && w.navigation && w.navigation.location ? w.navigation.location.pathname : null;
    r || (k = k.toLowerCase(),
    Y = Y ? Y.toLowerCase() : null,
    M = M.toLowerCase()),
    Y && T && (Y = gn(Y, T) || Y);
    const F = M !== "/" && M.endsWith("/") ? M.length - 1 : M.length;
    let W = k === M || !f && k.startsWith(M) && k.charAt(F) === "/", oe = Y != null && (Y === M || !f && Y.startsWith(M) && Y.charAt(M.length) === "/"), I = {
        isActive: W,
        isPending: oe,
        isTransitioning: N
    }, ye = W ? l : void 0, Ce;
    typeof u == "function" ? Ce = u(I) : Ce = [u, W ? "active" : null, oe ? "pending" : null, N ? "transitioning" : null].filter(Boolean).join(" ");
    let V = typeof d == "function" ? d(I) : d;
    return U.createElement(ge, {
        ...x,
        "aria-current": ye,
        className: Ce,
        ref: b,
        style: V,
        to: m,
        viewTransition: h
    }, typeof p == "function" ? p(I) : p)
});
b2.displayName = "NavLink";
var w2 = U.forwardRef( ({discover: i="render", fetcherKey: l, navigate: r, reloadDocument: u, replace: f, state: d, method: m=Ms, action: h, onSubmit: p, relative: x, preventScrollReset: b, viewTransition: y, unstable_defaultShouldRevalidate: S, ...w}, j) => {
    let {unstable_useTransitions: T} = U.useContext(Lt)
      , N = C2()
      , M = _2(h, {
        relative: x
    })
      , k = m.toLowerCase() === "get" ? "get" : "post"
      , Y = typeof h == "string" && hp.test(h)
      , F = W => {
        if (p && p(W),
        W.defaultPrevented)
            return;
        W.preventDefault();
        let oe = W.nativeEvent.submitter
          , I = oe?.getAttribute("formmethod") || m
          , ye = () => N(oe || W.currentTarget, {
            fetcherKey: l,
            method: I,
            navigate: r,
            replace: f,
            state: d,
            relative: x,
            preventScrollReset: b,
            viewTransition: y,
            unstable_defaultShouldRevalidate: S
        });
        T && r !== !1 ? U.startTransition( () => ye()) : ye()
    }
    ;
    return U.createElement("form", {
        ref: j,
        method: k,
        action: M,
        onSubmit: u ? p : F,
        ...w,
        "data-discover": !Y && i === "render" ? "true" : void 0
    })
}
);
w2.displayName = "Form";
function S2(i) {
    return `${i} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`
}
function mp(i) {
    let l = U.useContext(Wa);
    return Ze(l, S2(i)),
    l
}
function j2(i, {target: l, replace: r, unstable_mask: u, state: f, preventScrollReset: d, relative: m, viewTransition: h, unstable_defaultShouldRevalidate: p, unstable_useTransitions: x}={}) {
    let b = rp()
      , y = Kt()
      , S = si(i, {
        relative: m
    });
    return U.useCallback(w => {
        if (e2(w, l)) {
            w.preventDefault();
            let j = r !== void 0 ? r : ai(y) === ai(S)
              , T = () => b(i, {
                replace: j,
                unstable_mask: u,
                state: f,
                preventScrollReset: d,
                relative: m,
                viewTransition: h,
                unstable_defaultShouldRevalidate: p
            });
            x ? U.startTransition( () => T()) : T()
        }
    }
    , [y, b, S, r, u, f, l, i, d, m, h, p, x])
}
var N2 = 0
  , E2 = () => `__${String(++N2)}__`;
function C2() {
    let {router: i} = mp("useSubmit")
      , {basename: l} = U.useContext(Lt)
      , r = Xb()
      , u = i.fetch
      , f = i.navigate;
    return U.useCallback(async (d, m={}) => {
        let {action: h, method: p, encType: x, formData: b, body: y} = a2(d, l);
        if (m.navigate === !1) {
            let S = m.fetcherKey || E2();
            await u(S, r, m.action || h, {
                unstable_defaultShouldRevalidate: m.unstable_defaultShouldRevalidate,
                preventScrollReset: m.preventScrollReset,
                formData: b,
                body: y,
                formMethod: m.method || p,
                formEncType: m.encType || x,
                flushSync: m.flushSync
            })
        } else
            await f(m.action || h, {
                unstable_defaultShouldRevalidate: m.unstable_defaultShouldRevalidate,
                preventScrollReset: m.preventScrollReset,
                formData: b,
                body: y,
                formMethod: m.method || p,
                formEncType: m.encType || x,
                replace: m.replace,
                state: m.state,
                fromRouteId: r,
                flushSync: m.flushSync,
                viewTransition: m.viewTransition
            })
    }
    , [u, f, l, r])
}
function _2(i, {relative: l}={}) {
    let {basename: r} = U.useContext(Lt)
      , u = U.useContext(Zt);
    Ze(u, "useFormAction must be used inside a RouteContext");
    let[f] = u.matches.slice(-1)
      , d = {
        ...si(i || ".", {
            relative: l
        })
    }
      , m = Kt();
    if (i == null) {
        d.search = m.search;
        let h = new URLSearchParams(d.search)
          , p = h.getAll("index");
        if (p.some(b => b === "")) {
            h.delete("index"),
            p.filter(y => y).forEach(y => h.append("index", y));
            let b = h.toString();
            d.search = b ? `?${b}` : ""
        }
    }
    return (!i || i === ".") && f.route.index && (d.search = d.search ? d.search.replace(/^\?/, "?index&") : "?index"),
    r !== "/" && (d.pathname = d.pathname === "/" ? r : Qt([r, d.pathname])),
    ai(d)
}
function T2(i, {relative: l}={}) {
    let r = U.useContext(ap);
    Ze(r != null, "`useViewTransitionState` must be used within `react-router-dom`'s `RouterProvider`.  Did you accidentally import `RouterProvider` from `react-router`?");
    let {basename: u} = mp("useViewTransitionState")
      , f = si(i, {
        relative: l
    });
    if (!r.isTransitioning)
        return !1;
    let d = gn(r.currentLocation.pathname, u) || r.currentLocation.pathname
      , m = gn(r.nextLocation.pathname, u) || r.nextLocation.pathname;
    return Bs(f.pathname, m) != null || Bs(f.pathname, d) != null
}
function A2() {
    const i = Kt();
    return o.jsxs("div", {
        className: "relative flex flex-col items-center justify-center h-screen text-center px-4",
        children: [o.jsx("h1", {
            className: "absolute bottom-0 text-9xl md:text-[12rem] font-black text-gray-50 select-none pointer-events-none z-0",
            children: "404"
        }), o.jsxs("div", {
            className: "relative z-10",
            children: [o.jsx("h1", {
                className: "text-xl md:text-2xl font-semibold mt-6",
                children: "This page has not been generated"
            }), o.jsx("p", {
                className: "mt-2 text-base text-gray-400 font-mono",
                children: i.pathname
            }), o.jsx("p", {
                className: "mt-4 text-lg md:text-xl text-gray-500",
                children: "Tell me more about this page, so I can generate it"
            })]
        })]
    })
}
function Ft() {
    const [i,l] = U.useState(!1)
      , [r,u] = U.useState(!1)
      , f = Kt();
    U.useEffect( () => {
        const m = () => {
            l(window.scrollY > 50)
        }
        ;
        return window.addEventListener("scroll", m),
        () => window.removeEventListener("scroll", m)
    }
    , []);
    const d = [{
        name: "Home",
        path: "/"
    }, {
        name: "Shop",
        path: "/shop"
    }, {
        name: "Benefits",
        path: "/benefits"
    }, {
        name: "About",
        path: "/about"
    }, {
        name: "Blog",
        path: "/blog"
    }, {
        name: "Contact",
        path: "/contact"
    }];
    return o.jsxs("nav", {
        className: `fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${i ? "bg-white shadow-md" : "bg-transparent"}`,
        children: [o.jsx("div", {
            className: "max-w-7xl mx-auto px-6 lg:px-8",
            children: o.jsxs("div", {
                className: "flex items-center justify-between h-20",
                children: [o.jsx(ge, {
                    to: "/",
                    className: "flex items-center space-x-2",
                    children: f.pathname === "/" ? o.jsxs("h1", {
                        className: "text-2xl font-bold",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: [o.jsx("span", {
                            className: `${i ? "text-gray-900" : "text-white"}`,
                            children: "Natural"
                        }), o.jsx("span", {
                            className: "text-teal-600",
                            children: "Wellness"
                        })]
                    }) : o.jsxs("div", {
                        className: "text-2xl font-bold",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: [o.jsx("span", {
                            className: "text-gray-900",
                            children: "Natural"
                        }), o.jsx("span", {
                            className: "text-teal-600",
                            children: "Wellness"
                        })]
                    })
                }), o.jsx("div", {
                    className: "hidden lg:flex items-center space-x-8",
                    children: d.map(m => o.jsx(ge, {
                        to: m.path,
                        className: `text-sm font-medium transition-colors whitespace-nowrap ${f.pathname === m.path ? "text-teal-600" : i ? "text-gray-700 hover:text-teal-600" : "text-white hover:text-teal-200"}`,
                        children: m.name
                    }, m.path))
                }), o.jsxs("div", {
                    className: "hidden lg:flex items-center space-x-4",
                    children: [o.jsx("button", {
                        className: `w-10 h-10 flex items-center justify-center transition-colors cursor-pointer ${i ? "text-gray-700 hover:text-teal-600" : "text-white hover:text-teal-200"}`,
                        children: o.jsx("i", {
                            className: "ri-search-line text-xl"
                        })
                    }), o.jsx("button", {
                        className: `w-10 h-10 flex items-center justify-center transition-colors cursor-pointer ${i ? "text-gray-700 hover:text-teal-600" : "text-white hover:text-teal-200"}`,
                        children: o.jsx("i", {
                            className: "ri-user-line text-xl"
                        })
                    }), o.jsxs("button", {
                        className: `w-10 h-10 flex items-center justify-center relative transition-colors cursor-pointer ${i ? "text-gray-700 hover:text-teal-600" : "text-white hover:text-teal-200"}`,
                        children: [o.jsx("i", {
                            className: "ri-shopping-cart-line text-xl"
                        }), o.jsx("span", {
                            className: "absolute -top-1 -right-1 w-5 h-5 bg-teal-600 text-white text-xs rounded-full flex items-center justify-center",
                            children: "0"
                        })]
                    })]
                }), o.jsx("button", {
                    onClick: () => u(!r),
                    className: `lg:hidden w-10 h-10 flex items-center justify-center cursor-pointer ${i ? "text-gray-700" : "text-white"}`,
                    children: o.jsx("i", {
                        className: `${r ? "ri-close-line" : "ri-menu-line"} text-2xl`
                    })
                })]
            })
        }), r && o.jsx("div", {
            className: "lg:hidden bg-white border-t border-gray-200",
            children: o.jsxs("div", {
                className: "px-6 py-4 space-y-3",
                children: [d.map(m => o.jsx(ge, {
                    to: m.path,
                    onClick: () => u(!1),
                    className: `block py-2 text-sm font-medium ${f.pathname === m.path ? "text-teal-600" : "text-gray-700 hover:text-teal-600"}`,
                    children: m.name
                }, m.path)), o.jsxs("div", {
                    className: "flex items-center space-x-4 pt-4 border-t border-gray-200",
                    children: [o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center text-gray-700 hover:text-teal-600 cursor-pointer",
                        children: o.jsx("i", {
                            className: "ri-search-line text-xl"
                        })
                    }), o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center text-gray-700 hover:text-teal-600 cursor-pointer",
                        children: o.jsx("i", {
                            className: "ri-user-line text-xl"
                        })
                    }), o.jsxs("button", {
                        className: "w-10 h-10 flex items-center justify-center relative text-gray-700 hover:text-teal-600 cursor-pointer",
                        children: [o.jsx("i", {
                            className: "ri-shopping-cart-line text-xl"
                        }), o.jsx("span", {
                            className: "absolute -top-1 -right-1 w-5 h-5 bg-teal-600 text-white text-xs rounded-full flex items-center justify-center",
                            children: "0"
                        })]
                    })]
                })]
            })
        })]
    })
}
function Jt() {
    const i = async l => {
        l.preventDefault();
        const r = l.currentTarget
          , u = new FormData(r);
        try {
            .ok ? (alert("Thank you for subscribing!"),
            r.reset()) : alert("Something went wrong. Please try again.")
        } catch {
            alert("Failed to subscribe. Please try again.")
        }
    }
    ;
    return o.jsx("footer", {
        className: "bg-teal-900 text-white",
        children: o.jsxs("div", {
            className: "max-w-7xl mx-auto px-6 lg:px-8 py-16",
            children: [o.jsxs("div", {
                className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12",
                children: [o.jsxs("div", {
                    className: "lg:col-span-5",
                    children: [o.jsx(ge, {
                        to: "/",
                        className: "inline-block mb-4",
                        children: o.jsxs("div", {
                            className: "text-2xl font-bold",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: [o.jsx("span", {
                                className: "text-white",
                                children: "Natural"
                            }), o.jsx("span", {
                                className: "text-teal-300",
                                children: "Wellness"
                            })]
                        })
                    }), o.jsx("p", {
                        className: "text-teal-100 text-base mb-6 leading-relaxed",
                        children: "Your trusted source for natural pain relief and stress reduction. We believe in the power of nature to heal and restore balance."
                    }), o.jsxs("form", {
                        id: "footer_newsletter",
                        "": !0,
                        onSubmit: i,
                        className: "space-y-3",
                        children: [o.jsx("input", {
                            type: "email",
                            name: "email",
                            placeholder: "Your email address",
                            required: !0,
                            className: "w-full px-4 py-3 bg-transparent border border-teal-700 rounded-lg text-white placeholder-teal-300 focus:outline-none focus:border-teal-500 text-sm"
                        }), o.jsx("button", {
                            type: "submit",
                            className: "w-full px-6 py-3 bg-transparent border border-teal-500 text-teal-300 rounded-lg hover:bg-teal-800 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer",
                            children: "Subscribe to Newsletter"
                        })]
                    })]
                }), o.jsxs("div", {
                    className: "lg:col-span-2",
                    children: [o.jsx("h3", {
                        className: "text-base font-semibold mb-4 text-white",
                        children: "Shop"
                    }), o.jsxs("ul", {
                        className: "space-y-3",
                        children: [o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/shop",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "All Products"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/shop?category=pain-relief",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Pain Relief"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/shop?category=stress-relief",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Stress Relief"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/shop?category=sleep-support",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Sleep Support"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/shop?category=bundles",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Bundles"
                            })
                        })]
                    })]
                }), o.jsxs("div", {
                    className: "lg:col-span-2",
                    children: [o.jsx("h3", {
                        className: "text-base font-semibold mb-4 text-white",
                        children: "Learn"
                    }), o.jsxs("ul", {
                        className: "space-y-3",
                        children: [o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/benefits",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Benefits & Ingredients"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/about",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "About Us"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/blog",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Blog"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/faq",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "FAQ"
                            })
                        })]
                    })]
                }), o.jsxs("div", {
                    className: "lg:col-span-3",
                    children: [o.jsx("h3", {
                        className: "text-base font-semibold mb-4 text-white",
                        children: "Support"
                    }), o.jsxs("ul", {
                        className: "space-y-3",
                        children: [o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/contact",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Contact Us"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/shipping",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Shipping & Returns"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/privacy",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Privacy Policy"
                            })
                        }), o.jsx("li", {
                            children: o.jsx(ge, {
                                to: "/terms",
                                className: "text-teal-100 hover:text-white transition-colors text-sm",
                                children: "Terms & Conditions"
                            })
                        })]
                    })]
                })]
            }), o.jsx("div", {
                className: "mt-12 pt-8 border-t border-teal-800",
                children: o.jsxs("div", {
                    className: "flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0",
                    children: [o.jsx("p", {
                        className: "text-teal-200 text-sm",
                        children: "© 2024 NaturalWellness. All rights reserved."
                    }), o.jsxs("div", {
                        className: "flex items-center space-x-6",
                        children: [o.jsx("i", {
                            className: "ri-visa-line text-3xl text-teal-200"
                        }), o.jsx("i", {
                            className: "ri-mastercard-line text-3xl text-teal-200"
                        }), o.jsx("i", {
                            className: "fab fa-cc-amex text-3xl text-teal-200"
                        }), o.jsx("i", {
                            className: "fab fa-cc-paypal text-3xl text-teal-200"
                        })]
                    })]
                })
            })]
        })
    })
}

  , Ls = [{
    id: 1,
    name: "Sarah Mitchell",
    location: "Portland, OR",
    rating: 5,
    text: "After years of chronic back pain, I finally found relief with these natural supplements. Within two weeks, I noticed a significant reduction in discomfort. The best part is knowing I am using something completely natural and safe.",
    product: "Joint Support Formula",
    verified: !0,
    date: "2024-01-10"
}, {
    id: 2,
    name: "Michael Chen",
    location: "Austin, TX",
    rating: 5,
    text: "The Calm & Relief Capsules have been life-changing for managing my work stress. I feel more balanced and focused throughout the day without any drowsiness. Highly recommend to anyone dealing with daily stress.",
    product: "Calm & Relief Capsules",
    verified: !0,
    date: "2024-01-08"
}, {
    id: 3,
    name: "Emily Rodriguez",
    location: "Denver, CO",
    rating: 5,
    text: "I was skeptical about natural remedies, but these products exceeded all my expectations. My sleep quality has improved dramatically, and I wake up feeling truly refreshed. The ingredients are transparent and trustworthy.",
    product: "Sleep & Restore Blend",
    verified: !0,
    date: "2024-01-05"
}]
  , O2 = [{
    id: 1,
    icon: "leaf",
    title: "100% Natural Ingredients",
    description: "Every product is crafted with certified organic botanicals and herbs, sourced sustainably from trusted farms around the world."
}, {
    id: 2,
    icon: "shield-check",
    title: "Scientifically Backed",
    description: "Our formulas are developed with clinical research and tested for purity, potency, and effectiveness by independent laboratories."
}, {
    id: 3,
    icon: "heart",
    title: "Gentle & Effective",
    description: "Experience powerful relief without harsh chemicals or side effects. Our products work with your body naturally and safely."
}]
  
  , pp = [{
    id: 1,
    question: "Are your products safe to take daily?",
    answer: "Yes, all our products are formulated for daily use and made with natural, non-habit forming ingredients. However, we always recommend consulting with your healthcare provider before starting any new supplement regimen, especially if you have existing health conditions or take medications."
}, {
    id: 2,
    question: "How long does it take to see results?",
    answer: "Results vary by individual and product. Many customers report feeling initial benefits within 1-2 weeks of consistent use. For optimal results, we recommend using our products for at least 30 days as natural ingredients work gradually with your body."
}, {
    id: 3,
    question: "Are your products certified organic?",
    answer: "Yes, we use certified organic ingredients whenever possible. All our products are third-party tested for purity and potency, and we maintain strict quality control standards throughout our manufacturing process."
}, {
    id: 4,
    question: "Do you offer a money-back guarantee?",
    answer: "Absolutely! We offer a 30-day satisfaction guarantee. If you are not completely satisfied with your purchase, contact us for a full refund. We stand behind the quality and effectiveness of our products."
}, {
    id: 5,
    question: "Can I take multiple products together?",
    answer: "Yes, our products are designed to work synergistically together. Many customers use multiple products as part of their wellness routine. Check individual product pages for specific combination recommendations, or contact our wellness team for personalized guidance."
}, {
    id: 6,
    question: "What is your shipping policy?",
    answer: "We offer free standard shipping on all orders over $50 within the continental US. Orders typically ship within 1-2 business days and arrive within 3-5 business days. Express shipping options are available at checkout."
}];
function R2() {
    const [i,l] = U.useState(0)
      , [r,u] = U.useState(null)
      , [f,d] = U.useState("")
      , m = async h => {
        h.preventDefault();
        const p = h.currentTarget
          , x = new FormData(p);
        try {
           
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams(x).toString()
            })).ok ? (d(""),
            alert("Thank you for subscribing to our wellness community!"),
            p.reset()) : alert("Something went wrong. Please try again.")
        } catch {
            alert("Failed to subscribe. Please try again.")
        }
    }
    ;
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsxs("section", {
            className: "relative min-h-screen flex items-center",
            children: [o.jsxs("div", {
                className: "absolute inset-0",
                children: [o.jsx("img", {
                    s
                    className: "w-full h-full object-cover object-top"
                }), o.jsx("div", {
                    className: "absolute inset-0 bg-gradient-to-b from-black/40 via-black/30 to-black/40"
                })]
            }), o.jsx("div", {
                className: "relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-32 w-full",
                children: o.jsxs("div", {
                    className: "max-w-3xl",
                    children: [o.jsx("div", {
                        className: "inline-block px-4 py-2 bg-teal-600/90 text-white text-xs font-medium rounded-full mb-6",
                        children: "NATURAL PAIN & STRESS RELIEF"
                    }), o.jsxs("h1", {
                        className: "text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: ["Relief That Works,", o.jsx("br", {}), o.jsx("span", {
                            className: "text-teal-300",
                            children: "Naturally"
                        })]
                    }), o.jsx("p", {
                        className: "text-lg md:text-xl text-white/90 mb-8 leading-relaxed max-w-2xl",
                        children: "Discover the power of nature with our certified organic supplements designed to relieve pain, reduce stress, and restore your natural balance—without harsh chemicals."
                    }), o.jsxs("div", {
                        className: "flex flex-col sm:flex-row gap-4",
                        children: [o.jsxs(ge, {
                            to: "/shop",
                            className: "inline-flex items-center justify-center px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer",
                            children: ["Shop Products", o.jsx("i", {
                                className: "ri-arrow-right-line ml-2"
                            })]
                        }), o.jsx(ge, {
                            to: "/benefits",
                            className: "inline-flex items-center justify-center px-8 py-4 bg-transparent border-2 border-white text-white font-semibold rounded-full hover:bg-white/10 transition-all whitespace-nowrap cursor-pointer",
                            children: "Learn More"
                        })]
                    })]
                })
            })]
        }), o.jsx("section", {
            className: "bg-teal-50 py-8",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "grid grid-cols-2 md:grid-cols-5 gap-6 text-center",
                    children: [o.jsxs("div", {
                        className: "flex flex-col items-center",
                        children: [o.jsx("div", {
                            className: "w-12 h-12 flex items-center justify-center mb-2",
                            children: o.jsx("i", {
                                className: "ri-leaf-line text-3xl text-teal-600"
                            })
                        }), o.jsxs("p", {
                            className: "text-sm font-medium text-gray-800",
                            children: ["100% Natural", o.jsx("br", {}), "Ingredients"]
                        })]
                    }), o.jsxs("div", {
                        className: "flex flex-col items-center",
                        children: [o.jsx("div", {
                            className: "w-12 h-12 flex items-center justify-center mb-2",
                            children: o.jsx("i", {
                                className: "ri-shield-check-line text-3xl text-teal-600"
                            })
                        }), o.jsxs("p", {
                            className: "text-sm font-medium text-gray-800",
                            children: ["Certified", o.jsx("br", {}), "Organic"]
                        })]
                    }), o.jsxs("div", {
                        className: "flex flex-col items-center",
                        children: [o.jsx("div", {
                            className: "w-12 h-12 flex items-center justify-center mb-2",
                            children: o.jsx("i", {
                                className: "ri-medal-line text-3xl text-teal-600"
                            })
                        }), o.jsxs("p", {
                            className: "text-sm font-medium text-gray-800",
                            children: ["30-Day", o.jsx("br", {}), "Guarantee"]
                        })]
                    }), o.jsxs("div", {
                        className: "flex flex-col items-center",
                        children: [o.jsx("div", {
                            className: "w-12 h-12 flex items-center justify-center mb-2",
                            children: o.jsx("i", {
                                className: "ri-star-line text-3xl text-teal-600"
                            })
                        }), o.jsxs("p", {
                            className: "text-sm font-medium text-gray-800",
                            children: ["5000+ Happy", o.jsx("br", {}), "Customers"]
                        })]
                    }), o.jsxs("div", {
                        className: "flex flex-col items-center",
                        children: [o.jsx("div", {
                            className: "w-12 h-12 flex items-center justify-center mb-2",
                            children: o.jsx("i", {
                                className: "ri-truck-line text-3xl text-teal-600"
                            })
                        }), o.jsxs("p", {
                            className: "text-sm font-medium text-gray-800",
                            children: ["Free Shipping", o.jsx("br", {}), "Over $50"]
                        })]
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-12",
                    children: [o.jsxs("h2", {
                        className: "text-4xl md:text-5xl font-bold mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: [o.jsx("span", {
                            className: "text-gray-900",
                            children: "Relief That Works "
                        }), o.jsx("span", {
                            className: "text-amber-700",
                            children: "Naturally"
                        })]
                    }), o.jsx("p", {
                        className: "text-base text-gray-600 max-w-2xl mx-auto",
                        children: "Our most popular products, trusted by thousands for natural pain relief and stress reduction"
                    })]
                }), o.jsx("div", {
                    className: "overflow-x-auto pb-4 -mx-6 px-6",
                    "data-product-shop": !0,
                    children: o.jsx("div", {
                        className: "flex gap-5 min-w-max lg:grid lg:grid-cols-5 lg:min-w-0",
                        children: Fa.map(h => o.jsxs(ge, {
                            to: `/product/${h.id}`,
                            className: "flex-shrink-0 w-72 lg:w-auto bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group",
                            children: [o.jsx("div", {
                                className: "aspect-square bg-white p-6 relative overflow-hidden",
                                children: o.jsx("img", {
                                    src: h.image,
                                    alt: h.name,
                                    className: "w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                })
                            }), o.jsxs("div", {
                                className: "p-5",
                                children: [o.jsx("p", {
                                    className: "text-xs font-semibold text-teal-600 mb-2 tracking-wide",
                                    children: h.category
                                }), o.jsx("h3", {
                                    className: "text-base font-semibold text-gray-900 mb-3 line-clamp-2 min-h-[3rem]",
                                    children: h.name
                                }), o.jsxs("div", {
                                    className: "flex items-center justify-between",
                                    children: [o.jsxs("div", {
                                        className: "flex items-center gap-1",
                                        children: [o.jsx("i", {
                                            className: "ri-star-fill text-amber-400 text-sm"
                                        }), o.jsx("span", {
                                            className: "text-sm font-medium text-gray-700",
                                            children: h.rating
                                        }), o.jsxs("span", {
                                            className: "text-xs text-gray-500",
                                            children: ["(", h.reviews, ")"]
                                        })]
                                    }), o.jsxs("p", {
                                        className: "text-xl font-bold text-gray-900",
                                        children: ["$", h.price]
                                    })]
                                })]
                            })]
                        }, h.id))
                    })
                }), o.jsx("div", {
                    className: "text-center mt-10",
                    children: o.jsxs(ge, {
                        to: "/shop",
                        className: "inline-flex items-center px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-md hover:shadow-lg whitespace-nowrap cursor-pointer",
                        children: ["View All Products", o.jsx("i", {
                            className: "ri-arrow-right-line ml-2"
                        })]
                    })
                })]
            })
        }), o.jsx("section", {
            className: "py-24 bg-white",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-16",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Why Choose Natural Wellness"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 max-w-2xl mx-auto",
                        children: "We believe in the power of nature to heal. Every product is crafted with care, backed by science, and designed to work with your body."
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-3 gap-12",
                    children: O2.map(h => o.jsxs("div", {
                        className: "text-center",
                        children: [o.jsx("div", {
                            className: "w-28 h-28 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center",
                            children: o.jsx("i", {
                                className: `ri-${h.icon}-line text-5xl text-teal-600`
                            })
                        }), o.jsx("h3", {
                            className: "text-xl font-semibold text-gray-900 mb-3",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: h.title
                        }), o.jsx("p", {
                            className: "text-base text-gray-600 leading-relaxed",
                            children: h.description
                        })]
                    }, h.id))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "grid grid-cols-1 lg:grid-cols-5 gap-12 items-center",
                    children: [o.jsx("div", {
                        className: "lg:col-span-3",
                        children: o.jsx("div", {
                            className: "rounded-3xl overflow-hidden shadow-lg h-full min-h-[500px]",
                            children: o.jsx("img", {
                                
                                alt: "Natural Ingredients",
                                className: "w-full h-full object-cover object-top"
                            })
                        })
                    }), o.jsxs("div", {
                        className: "lg:col-span-2 lg:pl-8",
                        children: [o.jsx("p", {
                            className: "text-xs font-semibold text-teal-600 mb-3 tracking-wide uppercase",
                            children: "Our Philosophy"
                        }), o.jsxs("h2", {
                            className: "text-4xl font-bold text-gray-900 mb-6 leading-tight",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: ["Nature's Wisdom,", o.jsx("br", {}), "Modern Science"]
                        }), o.jsxs("div", {
                            className: "space-y-4 text-base text-gray-600 leading-relaxed",
                            children: [o.jsx("p", {
                                children: "For thousands of years, humans have turned to nature for healing. Today, we combine this ancient wisdom with modern scientific research to create products that truly work."
                            }), o.jsx("p", {
                                children: "Every ingredient is carefully selected for its proven benefits, sourced sustainably, and tested rigorously for purity and potency. We believe you deserve to know exactly what you're putting in your body."
                            }), o.jsx("p", {
                                children: "Our commitment to transparency, quality, and effectiveness has helped thousands of people find natural relief from pain and stress—without the side effects of synthetic alternatives."
                            })]
                        }), o.jsxs(ge, {
                            to: "/benefits",
                            className: "inline-flex items-center mt-8 px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-md whitespace-nowrap cursor-pointer",
                            children: ["Explore Our Ingredients", o.jsx("i", {
                                className: "ri-arrow-right-line ml-2"
                            })]
                        })]
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-100",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-12",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Powerful Natural Ingredients"
                    }), o.jsx("p", {
                        className: "text-base text-gray-600 max-w-2xl mx-auto",
                        children: "Each ingredient is chosen for its proven therapeutic benefits and sourced from trusted organic farms"
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6",
                    children: gp.map(h => o.jsxs("div", {
                        className: "bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all",
                        children: [o.jsx("div", {
                            className: "aspect-square bg-white p-8",
                            children: o.jsx("img", {
                                src: h.image,
                                alt: h.name,
                                className: "w-full h-full object-cover rounded-xl"
                            })
                        }), o.jsxs("div", {
                            className: "p-6",
                            children: [o.jsxs("div", {
                                className: "flex items-center justify-between mb-2",
                                children: [o.jsx("h3", {
                                    className: "text-lg font-semibold text-gray-900",
                                    children: h.name
                                }), o.jsx("div", {
                                    className: "w-5 h-5 flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-checkbox-circle-fill text-xl text-teal-600"
                                    })
                                })]
                            }), o.jsx("p", {
                                className: "text-sm font-medium text-teal-600 mb-2",
                                children: h.benefit
                            }), o.jsx("p", {
                                className: "text-sm text-gray-600 leading-relaxed",
                                children: h.description
                            })]
                        })]
                    }, h.id))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-white",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-12",
                    children: [o.jsx("p", {
                        className: "text-sm font-semibold text-teal-600 mb-2 tracking-wide uppercase",
                        children: "Customer Stories"
                    }), o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Real Results, Real People"
                    })]
                }), o.jsxs("div", {
                    className: "grid grid-cols-1 lg:grid-cols-5 gap-12 items-center",
                    children: [o.jsxs("div", {
                        className: "lg:col-span-3",
                        children: [o.jsxs("div", {
                            className: "relative",
                            children: [o.jsx("i", {
                                className: "ri-double-quotes-l text-7xl text-teal-100 absolute -top-4 -left-2"
                            }), o.jsx("blockquote", {
                                className: "relative z-10 text-3xl md:text-4xl font-medium text-gray-900 leading-snug mb-8",
                                style: {
                                    fontFamily: "Lora, serif"
                                },
                                children: Ls[i].text
                            }), o.jsxs("div", {
                                className: "flex items-center gap-4",
                                children: [o.jsxs("div", {
                                    children: [o.jsx("p", {
                                        className: "text-lg font-semibold text-gray-900",
                                        children: Ls[i].name
                                    }), o.jsx("p", {
                                        className: "text-sm text-gray-600",
                                        children: Ls[i].location
                                    })]
                                }), o.jsxs("div", {
                                    className: "flex items-center gap-1 px-3 py-1 bg-teal-50 rounded-full",
                                    children: [o.jsx("i", {
                                        className: "ri-checkbox-circle-fill text-teal-600 text-sm"
                                    }), o.jsx("span", {
                                        className: "text-xs font-medium text-teal-700",
                                        children: "Verified Purchase"
                                    })]
                                })]
                            })]
                        }), o.jsx("div", {
                            className: "flex gap-2 mt-8",
                            children: Ls.map( (h, p) => o.jsx("button", {
                                onClick: () => l(p),
                                className: `h-2 rounded-full transition-all cursor-pointer ${p === i ? "w-8 bg-teal-600" : "w-2 bg-gray-300"}`
                            }, p))
                        })]
                    }), o.jsx("div", {
                        className: "lg:col-span-2",
                        children: o.jsx("div", {
                            className: "rounded-3xl overflow-hidden shadow-lg h-full min-h-[400px]",
                            children: o.jsx("img", {                                alt: "Customer testimonial",
                                className: "w-full h-full object-cover object-top grayscale"
                            })
                        })
                    })]
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "flex items-end justify-between mb-12",
                    children: [o.jsxs("div", {
                        children: [o.jsx("h2", {
                            className: "text-4xl md:text-5xl font-bold text-gray-900 mb-3",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Wellness Insights"
                        }), o.jsx("p", {
                            className: "text-base text-gray-600",
                            children: "Expert advice and tips for natural health and wellness"
                        })]
                    }), o.jsxs(ge, {
                        to: "/blog",
                        className: "hidden md:inline-flex items-center text-teal-600 font-semibold hover:text-teal-700 transition-colors cursor-pointer whitespace-nowrap",
                        children: ["View All Articles", o.jsx("i", {
                            className: "ri-arrow-right-line ml-2"
                        })]
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-3 gap-8",
                    children: qt.map(h => o.jsx("article", {
                        className: "bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all group cursor-pointer",
                        children: o.jsxs(ge, {
                            to: `/blog/${h.id}`,
                            children: [o.jsx("div", {
                                className: "aspect-video overflow-hidden",
                                children: o.jsx("img", {
                                    src: h.image,
                                    alt: h.title,
                                    className: "w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                                })
                            }), o.jsxs("div", {
                                className: "p-6",
                                children: [o.jsxs("div", {
                                    className: "flex items-center gap-3 mb-3",
                                    children: [o.jsx("span", {
                                        className: "text-xs font-semibold text-teal-600 uppercase tracking-wide",
                                        children: h.category
                                    }), o.jsx("span", {
                                        className: "text-xs text-gray-500",
                                        children: h.readTime
                                    })]
                                }), o.jsx("h3", {
                                    className: "text-xl font-semibold text-gray-900 mb-3 group-hover:text-teal-600 transition-colors",
                                    style: {
                                        fontFamily: "Lora, serif"
                                    },
                                    children: h.title
                                }), o.jsx("p", {
                                    className: "text-sm text-gray-600 leading-relaxed mb-4",
                                    children: h.excerpt
                                }), o.jsxs("div", {
                                    className: "flex items-center justify-between text-xs text-gray-500",
                                    children: [o.jsx("span", {
                                        children: h.author
                                    }), o.jsx("span", {
                                        children: h.date
                                    })]
                                })]
                            })]
                        })
                    }, h.id))
                }), o.jsx("div", {
                    className: "text-center mt-8 md:hidden",
                    children: o.jsxs(ge, {
                        to: "/blog",
                        className: "inline-flex items-center text-teal-600 font-semibold hover:text-teal-700 transition-colors cursor-pointer whitespace-nowrap",
                        children: ["View All Articles", o.jsx("i", {
                            className: "ri-arrow-right-line ml-2"
                        })]
                    })
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-white",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-12",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Frequently Asked Questions"
                    }), o.jsx("p", {
                        className: "text-base text-gray-600",
                        children: "Everything you need to know about our products and natural wellness"
                    })]
                }), o.jsx("div", {
                    className: "space-y-4",
                    children: pp.slice(0, 5).map(h => o.jsxs("div", {
                        className: "border border-gray-200 rounded-xl overflow-hidden",
                        children: [o.jsxs("button", {
                            onClick: () => u(r === h.id ? null : h.id),
                            className: "w-full px-6 py-5 flex items-center justify-between text-left hover:bg-stone-50 transition-colors cursor-pointer",
                            children: [o.jsx("h4", {
                                className: "text-base font-semibold text-gray-900 pr-4",
                                children: h.question
                            }), o.jsx("i", {
                                className: `ri-${r === h.id ? "subtract" : "add"}-line text-xl text-teal-600 flex-shrink-0`
                            })]
                        }), r === h.id && o.jsx("div", {
                            className: "px-6 pb-5",
                            children: o.jsx("p", {
                                className: "text-sm text-gray-600 leading-relaxed",
                                children: h.answer
                            })
                        })]
                    }, h.id))
                }), o.jsx("div", {
                    className: "text-center mt-8",
                    children: o.jsxs(ge, {
                        to: "/faq",
                        className: "inline-flex items-center text-teal-600 font-semibold hover:text-teal-700 transition-colors cursor-pointer whitespace-nowrap",
                        children: ["View All Questions", o.jsx("i", {
                            className: "ri-arrow-right-line ml-2"
                        })]
                    })
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-teal-50",
            children: o.jsxs("div", {
                className: "max-w-2xl mx-auto px-6 lg:px-8 text-center",
                children: [o.jsx("h2", {
                    className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Join Our Wellness Community"
                }), o.jsx("p", {
                    className: "text-base text-gray-700 mb-8 leading-relaxed",
                    children: "Get exclusive wellness tips, natural health advice, and special offers delivered to your inbox. Start your journey to better health today."
                }), o.jsxs("form", {
                    id: "newsletter_signup",
                    onSubmit: m,
                    className: "max-w-md mx-auto",
                    children: [o.jsxs("div", {
                        className: "flex flex-col gap-3",
                        children: [o.jsx("input", {
                            type: "email",
                            name: "email",
                            value: f,
                            onChange: h => d(h.target.value),
                            placeholder: "Enter your email address",
                            required: !0,
                            className: "w-full px-6 py-4 bg-white rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                        }), o.jsxs("button", {
                            type: "submit",
                            className: "w-full px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-md hover:shadow-lg whitespace-nowrap cursor-pointer",
                            children: ["Subscribe Now", o.jsx("i", {
                                className: "ri-arrow-right-line ml-2"
                            })]
                        })]
                    }), o.jsx("p", {
                        className: "text-xs text-gray-600 mt-4",
                        children: "We respect your privacy. Unsubscribe anytime."
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function L2() {
    const [i,l] = U.useState("all")
      , [r,u] = U.useState("all")
      , [f,d] = U.useState("featured")
      , m = [{
        id: "all",
        name: "All Products"
    }, {
        id: "pain-relief",
        name: "Pain Relief"
    }, {
        id: "stress-relief",
        name: "Stress Relief"
    }, {
        id: "sleep-support",
        name: "Sleep Support"
    }, {
        id: "topical",
        name: "Topical Relief"
    }, {
        id: "bundles",
        name: "Bundles"
    }]
      , h = [{
        id: "all",
        name: "All Prices"
    }, {
        id: "under-40",
        name: "Under $40"
    }, {
        id: "40-50",
        name: "$40 - $50"
    }, {
        id: "over-50",
        name: "Over $50"
    }];
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("section", {
            className: "pt-32 pb-16 bg-gradient-to-b from-teal-50 to-white",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8 text-center",
                children: [o.jsx("h1", {
                    className: "text-5xl md:text-6xl font-bold text-gray-900 mb-4",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Shop Natural Wellness"
                }), o.jsx("p", {
                    className: "text-lg text-gray-600 max-w-2xl mx-auto",
                    children: "Discover our complete collection of natural supplements designed to relieve pain, reduce stress, and support your wellness journey"
                })]
            })
        }), o.jsx("section", {
            className: "py-12",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "flex flex-col lg:flex-row gap-8",
                    children: [o.jsx("aside", {
                        className: "lg:w-64 flex-shrink-0",
                        children: o.jsxs("div", {
                            className: "bg-stone-50 rounded-2xl p-6 sticky top-24",
                            children: [o.jsx("h3", {
                                className: "text-lg font-semibold text-gray-900 mb-4",
                                children: "Filters"
                            }), o.jsxs("div", {
                                className: "mb-6",
                                children: [o.jsx("h4", {
                                    className: "text-sm font-semibold text-gray-700 mb-3",
                                    children: "Category"
                                }), o.jsx("div", {
                                    className: "space-y-2",
                                    children: m.map(p => o.jsx("button", {
                                        onClick: () => l(p.id),
                                        className: `w-full text-left px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${i === p.id ? "bg-teal-600 text-white" : "bg-white text-gray-700 hover:bg-teal-50"}`,
                                        children: p.name
                                    }, p.id))
                                })]
                            }), o.jsxs("div", {
                                className: "mb-6",
                                children: [o.jsx("h4", {
                                    className: "text-sm font-semibold text-gray-700 mb-3",
                                    children: "Price Range"
                                }), o.jsx("div", {
                                    className: "space-y-2",
                                    children: h.map(p => o.jsx("button", {
                                        onClick: () => u(p.id),
                                        className: `w-full text-left px-4 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${r === p.id ? "bg-teal-600 text-white" : "bg-white text-gray-700 hover:bg-teal-50"}`,
                                        children: p.name
                                    }, p.id))
                                })]
                            }), o.jsxs("div", {
                                children: [o.jsx("h4", {
                                    className: "text-sm font-semibold text-gray-700 mb-3",
                                    children: "Benefits"
                                }), o.jsxs("div", {
                                    className: "space-y-2",
                                    children: [o.jsxs("label", {
                                        className: "flex items-center gap-2 cursor-pointer",
                                        children: [o.jsx("input", {
                                            type: "checkbox",
                                            className: "w-4 h-4 text-teal-600 rounded cursor-pointer"
                                        }), o.jsx("span", {
                                            className: "text-sm text-gray-700",
                                            children: "Natural Ingredients"
                                        })]
                                    }), o.jsxs("label", {
                                        className: "flex items-center gap-2 cursor-pointer",
                                        children: [o.jsx("input", {
                                            type: "checkbox",
                                            className: "w-4 h-4 text-teal-600 rounded cursor-pointer"
                                        }), o.jsx("span", {
                                            className: "text-sm text-gray-700",
                                            children: "Fast Acting"
                                        })]
                                    }), o.jsxs("label", {
                                        className: "flex items-center gap-2 cursor-pointer",
                                        children: [o.jsx("input", {
                                            type: "checkbox",
                                            className: "w-4 h-4 text-teal-600 rounded cursor-pointer"
                                        }), o.jsx("span", {
                                            className: "text-sm text-gray-700",
                                            children: "Non-Drowsy"
                                        })]
                                    }), o.jsxs("label", {
                                        className: "flex items-center gap-2 cursor-pointer",
                                        children: [o.jsx("input", {
                                            type: "checkbox",
                                            className: "w-4 h-4 text-teal-600 rounded cursor-pointer"
                                        }), o.jsx("span", {
                                            className: "text-sm text-gray-700",
                                            children: "Organic Certified"
                                        })]
                                    })]
                                })]
                            })]
                        })
                    }), o.jsxs("div", {
                        className: "flex-1",
                        children: [o.jsxs("div", {
                            className: "flex items-center justify-between mb-8",
                            children: [o.jsxs("p", {
                                className: "text-sm text-gray-600",
                                children: ["Showing ", o.jsx("strong", {
                                    children: "12 products"
                                })]
                            }), o.jsxs("select", {
                                value: f,
                                onChange: p => d(p.target.value),
                                className: "px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 cursor-pointer",
                                children: [o.jsx("option", {
                                    value: "featured",
                                    children: "Featured"
                                }), o.jsx("option", {
                                    value: "price-low",
                                    children: "Price: Low to High"
                                }), o.jsx("option", {
                                    value: "price-high",
                                    children: "Price: High to Low"
                                }), o.jsx("option", {
                                    value: "rating",
                                    children: "Highest Rated"
                                }), o.jsx("option", {
                                    value: "newest",
                                    children: "Newest"
                                })]
                            })]
                        }), o.jsx("div", {
                            className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6",
                            "data-product-shop": !0,
                            children: [...Fa, ...Fa].slice(0, 12).map( (p, x) => o.jsxs(ge, {
                                to: `/product/${p.id}`,
                                className: "bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group",
                                children: [o.jsxs("div", {
                                    className: "aspect-square bg-white p-6 relative overflow-hidden",
                                    children: [o.jsx("img", {
                                        src: p.image,
                                        alt: p.name,
                                        className: "w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                    }), p.id === 5 && o.jsx("div", {
                                        className: "absolute top-4 right-4 px-3 py-1 bg-amber-500 text-white text-xs font-semibold rounded-full",
                                        children: "SAVE 25%"
                                    })]
                                }), o.jsxs("div", {
                                    className: "p-5",
                                    children: [o.jsx("p", {
                                        className: "text-xs font-semibold text-teal-600 mb-2 tracking-wide",
                                        children: p.category
                                    }), o.jsx("h3", {
                                        className: "text-base font-semibold text-gray-900 mb-3 line-clamp-2 min-h-[3rem]",
                                        children: p.name
                                    }), o.jsxs("div", {
                                        className: "flex items-center gap-1 mb-3",
                                        children: [[...Array(5)].map( (b, y) => o.jsx("i", {
                                            className: `ri-star-${y < Math.floor(p.rating) ? "fill" : "line"} text-amber-400 text-sm`
                                        }, y)), o.jsx("span", {
                                            className: "text-sm font-medium text-gray-700 ml-1",
                                            children: p.rating
                                        }), o.jsxs("span", {
                                            className: "text-xs text-gray-500",
                                            children: ["(", p.reviews, ")"]
                                        })]
                                    }), o.jsxs("div", {
                                        className: "flex items-center justify-between",
                                        children: [o.jsxs("p", {
                                            className: "text-xl font-bold text-gray-900",
                                            children: ["$", p.price]
                                        }), o.jsx("button", {
                                            className: "px-4 py-2 bg-teal-600 text-white text-sm font-medium rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap cursor-pointer",
                                            children: "Add to Cart"
                                        })]
                                    })]
                                })]
                            }, `${p.id}-${x}`))
                        })]
                    })]
                })
            })
        }), o.jsx(Jt, {})]
    })
}
function M2() {
    const {id: i} = zb()
      , [l,r] = U.useState(1)
      , [u,f] = U.useState(0)
      , [d,m] = U.useState("description")
      , h = Fa.find(y => y.id === Number(i)) || Fa[0]
      , p = [h.image, h.image, h.image]
      , x = [{
        id: 1,
        name: "Jennifer Martinez",
        rating: 5,
        date: "2024-01-15",
        verified: !0,
        text: "This product has been a game-changer for my chronic pain. I noticed results within the first week and have been using it daily ever since. Highly recommend!"
    }, {
        id: 2,
        name: "David Thompson",
        rating: 5,
        date: "2024-01-12",
        verified: !0,
        text: "Finally found a natural solution that actually works. No side effects, just pure relief. The quality is outstanding and customer service is excellent."
    }, {
        id: 3,
        name: "Rachel Kim",
        rating: 4,
        date: "2024-01-10",
        verified: !0,
        text: "Great product overall. Took about 2 weeks to feel the full effects, but definitely worth the wait. Will be ordering again."
    }]
      , b = Fa.filter(y => y.id !== h.id).slice(0, 4);
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("div", {
            className: "pt-28 pb-16",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("nav", {
                    className: "flex items-center gap-2 text-sm text-gray-600 mb-8",
                    children: [o.jsx(ge, {
                        to: "/",
                        className: "hover:text-teal-600 cursor-pointer",
                        children: "Home"
                    }), o.jsx("i", {
                        className: "ri-arrow-right-s-line"
                    }), o.jsx(ge, {
                        to: "/shop",
                        className: "hover:text-teal-600 cursor-pointer",
                        children: "Shop"
                    }), o.jsx("i", {
                        className: "ri-arrow-right-s-line"
                    }), o.jsx("span", {
                        className: "text-gray-900",
                        children: h.name
                    })]
                }), o.jsxs("div", {
                    className: "grid grid-cols-1 lg:grid-cols-2 gap-12 mb-20",
                    children: [o.jsxs("div", {
                        children: [o.jsx("div", {
                            className: "bg-stone-50 rounded-3xl p-8 mb-4 aspect-square",
                            children: o.jsx("img", {
                                src: p[u],
                                alt: h.name,
                                className: "w-full h-full object-contain"
                            })
                        }), o.jsx("div", {
                            className: "grid grid-cols-3 gap-4",
                            children: p.map( (y, S) => o.jsx("button", {
                                onClick: () => f(S),
                                className: `bg-stone-50 rounded-xl p-4 aspect-square cursor-pointer transition-all ${u === S ? "ring-2 ring-teal-600" : "hover:ring-2 hover:ring-gray-300"}`,
                                children: o.jsx("img", {
                                    src: y,
                                    alt: `View ${S + 1}`,
                                    className: "w-full h-full object-contain"
                                })
                            }, S))
                        })]
                    }), o.jsxs("div", {
                        children: [o.jsx("p", {
                            className: "text-sm font-semibold text-teal-600 mb-2 tracking-wide uppercase",
                            children: h.category
                        }), o.jsx("h1", {
                            className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: h.name
                        }), o.jsxs("div", {
                            className: "flex items-center gap-2 mb-6",
                            children: [o.jsx("div", {
                                className: "flex items-center gap-1",
                                children: [...Array(5)].map( (y, S) => o.jsx("i", {
                                    className: `ri-star-${S < Math.floor(h.rating) ? "fill" : "line"} text-amber-400 text-lg`
                                }, S))
                            }), o.jsx("span", {
                                className: "text-base font-medium text-gray-700",
                                children: h.rating
                            }), o.jsxs("span", {
                                className: "text-sm text-gray-500",
                                children: ["(", h.reviews, " reviews)"]
                            })]
                        }), o.jsxs("div", {
                            className: "mb-6",
                            children: [o.jsxs("p", {
                                className: "text-4xl font-bold text-gray-900",
                                children: ["$", h.price]
                            }), o.jsx("p", {
                                className: "text-sm text-gray-600 mt-1",
                                children: "Free shipping on orders over $50"
                            })]
                        }), o.jsxs("div", {
                            className: "bg-teal-50 rounded-xl p-6 mb-6",
                            children: [o.jsx("h3", {
                                className: "text-sm font-semibold text-gray-900 mb-3",
                                children: "Key Benefits:"
                            }), o.jsx("ul", {
                                className: "space-y-2",
                                children: h.benefits.map( (y, S) => o.jsxs("li", {
                                    className: "flex items-center gap-2 text-sm text-gray-700",
                                    children: [o.jsx("i", {
                                        className: "ri-checkbox-circle-fill text-teal-600"
                                    }), y]
                                }, S))
                            })]
                        }), o.jsxs("div", {
                            className: "flex items-center gap-4 mb-6",
                            children: [o.jsxs("div", {
                                className: "flex items-center border border-gray-300 rounded-lg",
                                children: [o.jsx("button", {
                                    onClick: () => r(Math.max(1, l - 1)),
                                    className: "w-12 h-12 flex items-center justify-center text-gray-700 hover:bg-gray-100 cursor-pointer",
                                    children: o.jsx("i", {
                                        className: "ri-subtract-line"
                                    })
                                }), o.jsx("span", {
                                    className: "w-16 text-center font-semibold",
                                    children: l
                                }), o.jsx("button", {
                                    onClick: () => r(l + 1),
                                    className: "w-12 h-12 flex items-center justify-center text-gray-700 hover:bg-gray-100 cursor-pointer",
                                    children: o.jsx("i", {
                                        className: "ri-add-line"
                                    })
                                })]
                            }), o.jsx("button", {
                                className: "flex-1 px-8 py-4 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-700 transition-all shadow-md hover:shadow-lg whitespace-nowrap cursor-pointer",
                                children: "Add to Cart"
                            })]
                        }), o.jsxs("div", {
                            className: "grid grid-cols-3 gap-4 pt-6 border-t border-gray-200",
                            children: [o.jsxs("div", {
                                className: "text-center",
                                children: [o.jsx("div", {
                                    className: "w-10 h-10 mx-auto mb-2 flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-shield-check-line text-2xl text-teal-600"
                                    })
                                }), o.jsx("p", {
                                    className: "text-xs text-gray-600",
                                    children: "30-Day Guarantee"
                                })]
                            }), o.jsxs("div", {
                                className: "text-center",
                                children: [o.jsx("div", {
                                    className: "w-10 h-10 mx-auto mb-2 flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-truck-line text-2xl text-teal-600"
                                    })
                                }), o.jsx("p", {
                                    className: "text-xs text-gray-600",
                                    children: "Free Shipping"
                                })]
                            }), o.jsxs("div", {
                                className: "text-center",
                                children: [o.jsx("div", {
                                    className: "w-10 h-10 mx-auto mb-2 flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-leaf-line text-2xl text-teal-600"
                                    })
                                }), o.jsx("p", {
                                    className: "text-xs text-gray-600",
                                    children: "100% Natural"
                                })]
                            })]
                        })]
                    })]
                }), o.jsxs("div", {
                    className: "mb-20",
                    children: [o.jsx("div", {
                        className: "border-b border-gray-200 mb-8",
                        children: o.jsx("div", {
                            className: "flex gap-8",
                            children: ["description", "ingredients", "usage", "reviews"].map(y => o.jsx("button", {
                                onClick: () => m(y),
                                className: `pb-4 text-sm font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${d === y ? "text-teal-600 border-b-2 border-teal-600" : "text-gray-600 hover:text-gray-900"}`,
                                children: y
                            }, y))
                        })
                    }), d === "description" && o.jsxs("div", {
                        className: "prose max-w-none",
                        children: [o.jsxs("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: ["Our ", h.name, " is carefully formulated with premium natural ingredients to provide effective relief without harsh chemicals. Each capsule contains a precise blend of organic botanicals that work synergistically to support your body's natural healing processes."]
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "Developed by wellness experts and backed by scientific research, this product has helped thousands of people find natural relief from discomfort and stress. We use only the highest quality ingredients, sourced sustainably from trusted organic farms around the world."
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed",
                            children: "Every batch is third-party tested for purity and potency, ensuring you receive a safe, effective product every time. Our commitment to quality and transparency means you can trust what you're putting in your body."
                        })]
                    }), d === "ingredients" && o.jsxs("div", {
                        children: [o.jsx("h3", {
                            className: "text-xl font-semibold text-gray-900 mb-4",
                            children: "Active Ingredients"
                        }), o.jsxs("ul", {
                            className: "space-y-3",
                            children: [o.jsxs("li", {
                                className: "flex items-start gap-3",
                                children: [o.jsx("i", {
                                    className: "ri-checkbox-circle-fill text-teal-600 mt-1"
                                }), o.jsxs("div", {
                                    children: [o.jsx("strong", {
                                        className: "text-gray-900",
                                        children: "Turmeric Root Extract (500mg)"
                                    }), o.jsx("p", {
                                        className: "text-sm text-gray-600",
                                        children: "Powerful anti-inflammatory properties support joint health and reduce discomfort"
                                    })]
                                })]
                            }), o.jsxs("li", {
                                className: "flex items-start gap-3",
                                children: [o.jsx("i", {
                                    className: "ri-checkbox-circle-fill text-teal-600 mt-1"
                                }), o.jsxs("div", {
                                    children: [o.jsx("strong", {
                                        className: "text-gray-900",
                                        children: "Ashwagandha (300mg)"
                                    }), o.jsx("p", {
                                        className: "text-sm text-gray-600",
                                        children: "Adaptogenic herb that helps manage stress and promotes calm energy"
                                    })]
                                })]
                            }), o.jsxs("li", {
                                className: "flex items-start gap-3",
                                children: [o.jsx("i", {
                                    className: "ri-checkbox-circle-fill text-teal-600 mt-1"
                                }), o.jsxs("div", {
                                    children: [o.jsx("strong", {
                                        className: "text-gray-900",
                                        children: "Magnesium Glycinate (200mg)"
                                    }), o.jsx("p", {
                                        className: "text-sm text-gray-600",
                                        children: "Essential mineral for muscle relaxation and nervous system support"
                                    })]
                                })]
                            }), o.jsxs("li", {
                                className: "flex items-start gap-3",
                                children: [o.jsx("i", {
                                    className: "ri-checkbox-circle-fill text-teal-600 mt-1"
                                }), o.jsxs("div", {
                                    children: [o.jsx("strong", {
                                        className: "text-gray-900",
                                        children: "Ginger Root (150mg)"
                                    }), o.jsx("p", {
                                        className: "text-sm text-gray-600",
                                        children: "Natural analgesic with anti-inflammatory benefits"
                                    })]
                                })]
                            })]
                        })]
                    }), d === "usage" && o.jsxs("div", {
                        children: [o.jsx("h3", {
                            className: "text-xl font-semibold text-gray-900 mb-4",
                            children: "How to Use"
                        }), o.jsxs("div", {
                            className: "space-y-4",
                            children: [o.jsxs("div", {
                                children: [o.jsx("strong", {
                                    className: "text-gray-900",
                                    children: "Recommended Dosage:"
                                }), o.jsx("p", {
                                    className: "text-sm text-gray-600 mt-1",
                                    children: "Take 2 capsules daily with food, or as directed by your healthcare provider."
                                })]
                            }), o.jsxs("div", {
                                children: [o.jsx("strong", {
                                    className: "text-gray-900",
                                    children: "Best Time to Take:"
                                }), o.jsx("p", {
                                    className: "text-sm text-gray-600 mt-1",
                                    children: "Morning and evening with meals for optimal absorption and consistent benefits throughout the day."
                                })]
                            }), o.jsxs("div", {
                                children: [o.jsx("strong", {
                                    className: "text-gray-900",
                                    children: "Important Notes:"
                                }), o.jsxs("ul", {
                                    className: "text-sm text-gray-600 mt-1 space-y-1 ml-4",
                                    children: [o.jsx("li", {
                                        children: "• Consult your healthcare provider before starting any new supplement"
                                    }), o.jsx("li", {
                                        children: "• Not recommended for pregnant or nursing women"
                                    }), o.jsx("li", {
                                        children: "• Store in a cool, dry place away from direct sunlight"
                                    }), o.jsx("li", {
                                        children: "• Keep out of reach of children"
                                    })]
                                })]
                            })]
                        })]
                    }), d === "reviews" && o.jsxs("div", {
                        children: [o.jsxs("div", {
                            className: "flex items-center justify-between mb-8",
                            children: [o.jsxs("div", {
                                children: [o.jsx("h3", {
                                    className: "text-xl font-semibold text-gray-900",
                                    children: "Customer Reviews"
                                }), o.jsxs("p", {
                                    className: "text-sm text-gray-600 mt-1",
                                    children: [h.reviews, " verified reviews"]
                                })]
                            }), o.jsx("button", {
                                className: "px-6 py-3 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition-colors whitespace-nowrap cursor-pointer",
                                children: "Write a Review"
                            })]
                        }), o.jsx("div", {
                            className: "space-y-6",
                            children: x.map(y => o.jsxs("div", {
                                className: "border-b border-gray-200 pb-6",
                                children: [o.jsxs("div", {
                                    className: "flex items-start justify-between mb-3",
                                    children: [o.jsxs("div", {
                                        children: [o.jsxs("div", {
                                            className: "flex items-center gap-2 mb-1",
                                            children: [o.jsx("strong", {
                                                className: "text-gray-900",
                                                children: y.name
                                            }), y.verified && o.jsxs("span", {
                                                className: "flex items-center gap-1 px-2 py-1 bg-teal-50 text-teal-700 text-xs font-medium rounded-full",
                                                children: [o.jsx("i", {
                                                    className: "ri-checkbox-circle-fill"
                                                }), "Verified"]
                                            })]
                                        }), o.jsx("div", {
                                            className: "flex items-center gap-1",
                                            children: [...Array(5)].map( (S, w) => o.jsx("i", {
                                                className: `ri-star-${w < y.rating ? "fill" : "line"} text-amber-400 text-sm`
                                            }, w))
                                        })]
                                    }), o.jsx("span", {
                                        className: "text-sm text-gray-500",
                                        children: y.date
                                    })]
                                }), o.jsx("p", {
                                    className: "text-sm text-gray-700 leading-relaxed",
                                    children: y.text
                                })]
                            }, y.id))
                        })]
                    })]
                }), o.jsxs("div", {
                    children: [o.jsx("h2", {
                        className: "text-3xl font-bold text-gray-900 mb-8",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "You May Also Like"
                    }), o.jsx("div", {
                        className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6",
                        "data-product-shop": !0,
                        children: b.map(y => o.jsxs(ge, {
                            to: `/product/${y.id}`,
                            className: "bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer group",
                            children: [o.jsx("div", {
                                className: "aspect-square bg-stone-50 p-6",
                                children: o.jsx("img", {
                                    src: y.image,
                                    alt: y.name,
                                    className: "w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                                })
                            }), o.jsxs("div", {
                                className: "p-5",
                                children: [o.jsx("p", {
                                    className: "text-xs font-semibold text-teal-600 mb-2 tracking-wide",
                                    children: y.category
                                }), o.jsx("h3", {
                                    className: "text-base font-semibold text-gray-900 mb-3 line-clamp-2",
                                    children: y.name
                                }), o.jsxs("p", {
                                    className: "text-xl font-bold text-gray-900",
                                    children: ["$", y.price]
                                })]
                            })]
                        }, y.id))
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}

      , l = [{
        icon: "leaf",
        title: "Natural First",
        description: "We believe nature provides the best solutions for health and wellness. Every ingredient is sourced from organic, sustainable farms."
    }, {
        icon: "microscope",
        title: "Science-Backed",
        description: "Our formulas are developed using clinical research and tested rigorously for safety, purity, and effectiveness."
    }, {
        icon: "heart",
        title: "Customer-Centered",
        description: "Your wellness journey is our priority. We provide personalized support and stand behind every product we sell."
    }, {
        icon: "recycle",
        title: "Sustainability",
        description: "We are committed to protecting the planet through sustainable sourcing, eco-friendly packaging, and ethical practices."
    }];
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("section", {
            className: "pt-32 pb-20 bg-gradient-to-b from-teal-50 to-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "max-w-3xl mx-auto text-center",
                    children: [o.jsx("h1", {
                        className: "text-5xl md:text-6xl font-bold text-gray-900 mb-6",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Our Story"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 leading-relaxed",
                        children: "NaturalWellness was born from a simple belief: that nature holds the key to true healing. We are dedicated to helping people find relief from pain and stress through the power of natural, organic ingredients."
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "grid grid-cols-1 lg:grid-cols-2 gap-16 items-center",
                    children: [o.jsx("div", {
                        className: "rounded-3xl overflow-hidden shadow-lg",
                        children: o.jsx("img", {
                            
                            alt: "Founder Story",
                            className: "w-full h-full object-cover object-top"
                        })
                    }), o.jsxs("div", {
                        children: [o.jsx("h2", {
                            className: "text-4xl font-bold text-gray-900 mb-6",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "A Journey to Natural Healing"
                        }), o.jsxs("div", {
                            className: "space-y-4 text-base text-gray-700 leading-relaxed",
                            children: [o.jsx("p", {
                                children: "After years of struggling with chronic pain and watching loved ones suffer from stress-related conditions, our founder Dr. Sarah Mitchell knew there had to be a better way. Traditional medications came with side effects and didn't address the root causes of discomfort."
                            }), o.jsx("p", {
                                children: "Sarah turned to nature, studying ancient healing traditions and modern botanical science. She discovered that natural ingredients, when properly formulated, could provide powerful relief without the drawbacks of synthetic alternatives."
                            }), o.jsx("p", {
                                children: "In 2018, NaturalWellness was founded with a mission to make these natural solutions accessible to everyone. Today, we have helped over 50,000 people find relief and reclaim their quality of life through the power of nature."
                            }), o.jsx("p", {
                                children: "Every product we create is a reflection of our commitment to quality, transparency, and your wellbeing. We are not just selling supplements—we are sharing a path to natural healing."
                            })]
                        })]
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-16",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Our Mission & Values"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 max-w-2xl mx-auto",
                        children: "We are guided by principles that put your health, the planet, and ethical practices at the forefront of everything we do."
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8",
                    children: l.map( (r, u) => o.jsxs("div", {
                        className: "bg-white rounded-2xl p-8 text-center shadow-sm hover:shadow-lg transition-all",
                        children: [o.jsx("div", {
                            className: "w-16 h-16 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center",
                            children: o.jsx("i", {
                                className: `ri-${r.icon}-line text-3xl text-teal-600`
                            })
                        }), o.jsx("h3", {
                            className: "text-xl font-semibold text-gray-900 mb-3",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: r.title
                        }), o.jsx("p", {
                            className: "text-sm text-gray-600 leading-relaxed",
                            children: r.description
                        })]
                    }, u))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-white",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-16",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Meet Our Team"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 max-w-2xl mx-auto",
                        children: "Our dedicated team of wellness experts, researchers, and healthcare professionals are committed to your health journey."
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-3 gap-12",
                    children: i.map(r => o.jsxs("div", {
                        className: "text-center",
                        children: [o.jsx("div", {
                            className: "mb-6 rounded-2xl overflow-hidden shadow-lg",
                            children: o.jsx("img", {
                                src: r.image,
                                alt: r.name,
                                className: "w-full aspect-square object-cover object-top"
                            })
                        }), o.jsx("h3", {
                            className: "text-xl font-semibold text-gray-900 mb-1",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: r.name
                        }), o.jsx("p", {
                            className: "text-sm font-medium text-teal-600 mb-3",
                            children: r.role
                        }), o.jsx("p", {
                            className: "text-sm text-gray-600 leading-relaxed",
                            children: r.bio
                        })]
                    }, r.id))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-teal-900 text-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "grid grid-cols-2 md:grid-cols-4 gap-8 text-center",
                    children: [o.jsxs("div", {
                        children: [o.jsx("p", {
                            className: "text-5xl font-bold mb-2",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "50K+"
                        }), o.jsx("p", {
                            className: "text-teal-200",
                            children: "Happy Customers"
                        })]
                    }), o.jsxs("div", {
                        children: [o.jsx("p", {
                            className: "text-5xl font-bold mb-2",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "100%"
                        }), o.jsx("p", {
                            className: "text-teal-200",
                            children: "Natural Ingredients"
                        })]
                    }), o.jsxs("div", {
                        children: [o.jsx("p", {
                            className: "text-5xl font-bold mb-2",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "6+"
                        }), o.jsx("p", {
                            className: "text-teal-200",
                            children: "Years of Excellence"
                        })]
                    }), o.jsxs("div", {
                        children: [o.jsx("p", {
                            className: "text-5xl font-bold mb-2",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "98%"
                        }), o.jsx("p", {
                            className: "text-teal-200",
                            children: "Satisfaction Rate"
                        })]
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8 text-center",
                children: [o.jsx("h2", {
                    className: "text-4xl md:text-5xl font-bold text-gray-900 mb-6",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Join Our Wellness Community"
                }), o.jsx("p", {
                    className: "text-lg text-gray-600 mb-8 leading-relaxed",
                    children: "Experience the difference that natural, science-backed wellness products can make in your life. Start your journey to better health today."
                }), o.jsxs("div", {
                    className: "flex flex-col sm:flex-row gap-4 justify-center",
                    children: [o.jsxs(ge, {
                        to: "/shop",
                        className: "inline-flex items-center justify-center px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer",
                        children: ["Shop Products", o.jsx("i", {
                            className: "ri-arrow-right-line ml-2"
                        })]
                    }), o.jsx(ge, {
                        to: "/contact",
                        className: "inline-flex items-center justify-center px-8 py-4 bg-transparent border-2 border-gray-900 text-gray-900 font-semibold rounded-full hover:bg-gray-900 hover:text-white transition-all whitespace-nowrap cursor-pointer",
                        children: "Contact Us"
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function z2() {
    const i = [{
        title: "Pain Relief",
        description: "Natural solutions for managing chronic pain and inflammation",
        benefits: ["Reduces joint pain and stiffness", "Supports muscle recovery", "Decreases inflammation naturally", "Improves mobility and flexibility"],
        icon: "heart-pulse"
    }, {
        title: "Stress Reduction",
        description: "Calm your mind and balance your nervous system",
        benefits: ["Lowers cortisol levels", "Promotes mental clarity", "Enhances mood naturally", "Supports emotional balance"],
        icon: "mental-health"
    }, {
        title: "Better Sleep",
        description: "Achieve deep, restorative sleep without dependency",
        benefits: ["Improves sleep quality", "Reduces time to fall asleep", "Non-habit forming", "Wake feeling refreshed"],
        icon: "moon"
    }, {
        title: "Overall Wellness",
        description: "Support your body's natural healing processes",
        benefits: ["Boosts immune function", "Increases energy levels", "Supports digestive health", "Promotes healthy aging"],
        icon: "heart"
    }]
      , l = [{
        title: "Clinical Research",
        description: "Our formulas are based on peer-reviewed studies and clinical trials that demonstrate the effectiveness of natural ingredients for pain relief and stress reduction.",
        icon: "flask"
    }, {
        title: "Third-Party Testing",
        description: "Every batch is tested by independent laboratories for purity, potency, and safety. We provide certificates of analysis for complete transparency.",
        icon: "shield-check"
    }, {
        title: "Quality Standards",
        description: "We follow GMP (Good Manufacturing Practices) and use only certified organic ingredients that meet the highest quality standards in the industry.",
        icon: "award"
    }];
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("section", {
            className: "pt-32 pb-20 bg-gradient-to-b from-teal-50 to-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "max-w-3xl mx-auto text-center",
                    children: [o.jsx("h1", {
                        className: "text-5xl md:text-6xl font-bold text-gray-900 mb-6",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Benefits & Ingredients"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 leading-relaxed",
                        children: "Discover the science behind our natural formulas and learn how powerful botanical ingredients can transform your health and wellbeing."
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-16",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "How Natural Wellness Helps You"
                    }), o.jsx("p", {
                        className: "text-base text-gray-600 max-w-2xl mx-auto",
                        children: "Our products are designed to address multiple aspects of your health, providing comprehensive support for your wellness journey."
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 gap-8",
                    children: i.map( (r, u) => o.jsxs("div", {
                        className: "bg-stone-50 rounded-2xl p-8",
                        children: [o.jsx("div", {
                            className: "w-14 h-14 mb-6 bg-teal-100 rounded-full flex items-center justify-center",
                            children: o.jsx("i", {
                                className: `ri-${r.icon}-line text-2xl text-teal-600`
                            })
                        }), o.jsx("h3", {
                            className: "text-2xl font-bold text-gray-900 mb-3",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: r.title
                        }), o.jsx("p", {
                            className: "text-sm text-gray-600 mb-6",
                            children: r.description
                        }), o.jsx("ul", {
                            className: "space-y-3",
                            children: r.benefits.map( (f, d) => o.jsxs("li", {
                                className: "flex items-start gap-3",
                                children: [o.jsx("i", {
                                    className: "ri-checkbox-circle-fill text-teal-600 mt-1"
                                }), o.jsx("span", {
                                    className: "text-sm text-gray-700",
                                    children: f
                                })]
                            }, d))
                        })]
                    }, u))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-16",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Our Key Ingredients"
                    }), o.jsx("p", {
                        className: "text-base text-gray-600 max-w-2xl mx-auto",
                        children: "Each ingredient is carefully selected for its proven therapeutic benefits and sourced from certified organic farms worldwide."
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8",
                    children: gp.map(r => o.jsxs("div", {
                        className: "bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all",
                        children: [o.jsx("div", {
                            className: "aspect-square bg-white p-8",
                            children: o.jsx("img", {
                                src: r.image,
                                alt: r.name,
                                className: "w-full h-full object-cover rounded-xl"
                            })
                        }), o.jsxs("div", {
                            className: "p-6",
                            children: [o.jsxs("div", {
                                className: "flex items-center justify-between mb-2",
                                children: [o.jsx("h3", {
                                    className: "text-xl font-semibold text-gray-900",
                                    style: {
                                        fontFamily: "Lora, serif"
                                    },
                                    children: r.name
                                }), o.jsx("div", {
                                    className: "w-6 h-6 flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-checkbox-circle-fill text-2xl text-teal-600"
                                    })
                                })]
                            }), o.jsx("p", {
                                className: "text-sm font-semibold text-teal-600 mb-3",
                                children: r.benefit
                            }), o.jsx("p", {
                                className: "text-sm text-gray-600 leading-relaxed",
                                children: r.description
                            })]
                        })]
                    }, r.id))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-white",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsxs("div", {
                    className: "text-center mb-16",
                    children: [o.jsx("h2", {
                        className: "text-4xl md:text-5xl font-bold text-gray-900 mb-4",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Science-Backed Quality"
                    }), o.jsx("p", {
                        className: "text-base text-gray-600 max-w-2xl mx-auto",
                        children: "We combine ancient wisdom with modern science to create products you can trust."
                    })]
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-3 gap-12",
                    children: l.map( (r, u) => o.jsxs("div", {
                        className: "text-center",
                        children: [o.jsx("div", {
                            className: "w-20 h-20 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center",
                            children: o.jsx("i", {
                                className: `ri-${r.icon}-line text-4xl text-teal-600`
                            })
                        }), o.jsx("h3", {
                            className: "text-xl font-semibold text-gray-900 mb-3",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: r.title
                        }), o.jsx("p", {
                            className: "text-sm text-gray-600 leading-relaxed",
                            children: r.description
                        })]
                    }, u))
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-teal-900 text-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "grid grid-cols-1 lg:grid-cols-2 gap-16 items-center",
                    children: [o.jsxs("div", {
                        children: [o.jsx("h2", {
                            className: "text-4xl md:text-5xl font-bold mb-6",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "How Natural Ingredients Work"
                        }), o.jsxs("div", {
                            className: "space-y-6",
                            children: [o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "flex-shrink-0 w-10 h-10 bg-teal-700 rounded-full flex items-center justify-center font-bold",
                                    children: "1"
                                }), o.jsxs("div", {
                                    children: [o.jsx("h4", {
                                        className: "text-lg font-semibold mb-2",
                                        children: "Absorption"
                                    }), o.jsx("p", {
                                        className: "text-teal-100 text-sm leading-relaxed",
                                        children: "Natural compounds are absorbed into your bloodstream, where they begin to interact with your body's systems."
                                    })]
                                })]
                            }), o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "flex-shrink-0 w-10 h-10 bg-teal-700 rounded-full flex items-center justify-center font-bold",
                                    children: "2"
                                }), o.jsxs("div", {
                                    children: [o.jsx("h4", {
                                        className: "text-lg font-semibold mb-2",
                                        children: "Activation"
                                    }), o.jsx("p", {
                                        className: "text-teal-100 text-sm leading-relaxed",
                                        children: "Active ingredients target inflammation, stress hormones, and pain receptors to provide relief at the source."
                                    })]
                                })]
                            }), o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "flex-shrink-0 w-10 h-10 bg-teal-700 rounded-full flex items-center justify-center font-bold",
                                    children: "3"
                                }), o.jsxs("div", {
                                    children: [o.jsx("h4", {
                                        className: "text-lg font-semibold mb-2",
                                        children: "Balance"
                                    }), o.jsx("p", {
                                        className: "text-teal-100 text-sm leading-relaxed",
                                        children: "Your body's natural healing processes are supported, promoting long-term wellness and balance."
                                    })]
                                })]
                            }), o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "flex-shrink-0 w-10 h-10 bg-teal-700 rounded-full flex items-center justify-center font-bold",
                                    children: "4"
                                }), o.jsxs("div", {
                                    children: [o.jsx("h4", {
                                        className: "text-lg font-semibold mb-2",
                                        children: "Results"
                                    }), o.jsx("p", {
                                        className: "text-teal-100 text-sm leading-relaxed",
                                        children: "With consistent use, you experience reduced pain, lower stress, better sleep, and improved overall wellness."
                                    })]
                                })]
                            })]
                        })]
                    }), o.jsx("div", {
                        className: "rounded-3xl overflow-hidden shadow-2xl",
                        children: o.jsx("img", {
                            f
                            alt: "How it works",
                            className: "w-full h-full object-cover object-top"
                        })
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-20 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8 text-center",
                children: [o.jsx("h2", {
                    className: "text-4xl md:text-5xl font-bold text-gray-900 mb-6",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Experience Natural Relief Today"
                }), o.jsx("p", {
                    className: "text-lg text-gray-600 mb-8 leading-relaxed",
                    children: "Join thousands of people who have found effective, natural solutions for pain and stress. Start your wellness journey with products backed by science and nature."
                }), o.jsxs(ge, {
                    to: "/shop",
                    className: "inline-flex items-center justify-center px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer",
                    children: ["Shop All Products", o.jsx("i", {
                        className: "ri-arrow-right-line ml-2"
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function xg() {
    const i = ["All", "Pain Management", "Stress Relief", "Sleep & Recovery", "Nutrition", "Lifestyle"];
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("section", {
            className: "pt-32 pb-20 bg-gradient-to-b from-teal-50 to-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "max-w-3xl mx-auto text-center",
                    children: [o.jsx("h1", {
                        className: "text-5xl md:text-6xl font-bold text-gray-900 mb-6",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Wellness Blog"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 leading-relaxed",
                        children: "Expert advice, natural health tips, and wellness insights to help you live your healthiest life naturally."
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-8 border-b border-gray-200",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsx("div", {
                    className: "flex flex-wrap gap-3 justify-center",
                    children: i.map(l => o.jsx("button", {
                        className: "px-6 py-2 bg-stone-50 text-gray-700 rounded-full hover:bg-teal-600 hover:text-white transition-colors text-sm font-medium whitespace-nowrap cursor-pointer",
                        children: l
                    }, l))
                })
            })
        }), o.jsx("section", {
            className: "py-16",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsx("div", {
                    className: "bg-stone-50 rounded-3xl overflow-hidden",
                    children: o.jsxs("div", {
                        className: "grid grid-cols-1 lg:grid-cols-2",
                        children: [o.jsx("div", {
                            className: "aspect-video lg:aspect-auto",
                            children: o.jsx("img", {
                                src: qt[0].image,
                                alt: qt[0].title,
                                className: "w-full h-full object-cover object-top"
                            })
                        }), o.jsxs("div", {
                            className: "p-8 lg:p-12 flex flex-col justify-center",
                            children: [o.jsxs("div", {
                                className: "flex items-center gap-3 mb-4",
                                children: [o.jsx("span", {
                                    className: "px-3 py-1 bg-teal-600 text-white text-xs font-semibold rounded-full uppercase tracking-wide",
                                    children: "Featured"
                                }), o.jsx("span", {
                                    className: "text-sm text-gray-600",
                                    children: qt[0].readTime
                                })]
                            }), o.jsx("h2", {
                                className: "text-3xl md:text-4xl font-bold text-gray-900 mb-4",
                                style: {
                                    fontFamily: "Lora, serif"
                                },
                                children: qt[0].title
                            }), o.jsx("p", {
                                className: "text-base text-gray-600 mb-6 leading-relaxed",
                                children: qt[0].excerpt
                            }), o.jsxs("div", {
                                className: "flex items-center justify-between",
                                children: [o.jsxs("div", {
                                    className: "text-sm text-gray-600",
                                    children: [o.jsx("span", {
                                        className: "font-medium",
                                        children: qt[0].author
                                    }), o.jsx("span", {
                                        className: "mx-2",
                                        children: "•"
                                    }), o.jsx("span", {
                                        children: qt[0].date
                                    })]
                                }), o.jsxs(ge, {
                                    to: `/blog/${qt[0].id}`,
                                    className: "inline-flex items-center text-teal-600 font-semibold hover:text-teal-700 transition-colors cursor-pointer whitespace-nowrap",
                                    children: ["Read More", o.jsx("i", {
                                        className: "ri-arrow-right-line ml-2"
                                    })]
                                })]
                            })]
                        })]
                    })
                })
            })
        }), o.jsx("section", {
            className: "py-16",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsx("h2", {
                    className: "text-3xl font-bold text-gray-900 mb-12",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Latest Articles"
                }), o.jsx("div", {
                    className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8",
                    children: [...qt, ...qt].slice(0, 9).map( (l, r) => o.jsx("article", {
                        className: "bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all group cursor-pointer",
                        children: o.jsxs(ge, {
                            to: `/blog/${l.id}`,
                            children: [o.jsx("div", {
                                className: "aspect-video overflow-hidden",
                                children: o.jsx("img", {
                                    src: l.image,
                                    alt: l.title,
                                    className: "w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                                })
                            }), o.jsxs("div", {
                                className: "p-6",
                                children: [o.jsxs("div", {
                                    className: "flex items-center gap-3 mb-3",
                                    children: [o.jsx("span", {
                                        className: "text-xs font-semibold text-teal-600 uppercase tracking-wide",
                                        children: l.category
                                    }), o.jsx("span", {
                                        className: "text-xs text-gray-500",
                                        children: l.readTime
                                    })]
                                }), o.jsx("h3", {
                                    className: "text-xl font-semibold text-gray-900 mb-3 group-hover:text-teal-600 transition-colors line-clamp-2",
                                    style: {
                                        fontFamily: "Lora, serif"
                                    },
                                    children: l.title
                                }), o.jsx("p", {
                                    className: "text-sm text-gray-600 leading-relaxed mb-4 line-clamp-3",
                                    children: l.excerpt
                                }), o.jsxs("div", {
                                    className: "flex items-center justify-between text-xs text-gray-500",
                                    children: [o.jsx("span", {
                                        children: l.author
                                    }), o.jsx("span", {
                                        children: l.date
                                    })]
                                })]
                            })]
                        })
                    }, `${l.id}-${r}`))
                }), o.jsxs("div", {
                    className: "flex items-center justify-center gap-2 mt-12",
                    children: [o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer",
                        children: o.jsx("i", {
                            className: "ri-arrow-left-s-line"
                        })
                    }), o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center bg-teal-600 text-white rounded-lg cursor-pointer",
                        children: "1"
                    }), o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer",
                        children: "2"
                    }), o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer",
                        children: "3"
                    }), o.jsx("button", {
                        className: "w-10 h-10 flex items-center justify-center border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer",
                        children: o.jsx("i", {
                            className: "ri-arrow-right-s-line"
                        })
                    })]
                })]
            })
        }), o.jsx("section", {
            className: "py-20 bg-teal-50",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8 text-center",
                children: [o.jsx("h2", {
                    className: "text-4xl font-bold text-gray-900 mb-4",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Get Wellness Tips in Your Inbox"
                }), o.jsx("p", {
                    className: "text-base text-gray-600 mb-8",
                    children: "Subscribe to receive expert advice, natural health tips, and exclusive content delivered weekly."
                }), o.jsxs("div", {
                    className: "flex flex-col sm:flex-row gap-3 max-w-md mx-auto",
                    children: [o.jsx("input", {
                        type: "email",
                        placeholder: "Enter your email",
                        className: "flex-1 px-6 py-4 bg-white rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    }), o.jsx("button", {
                        className: "px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-md whitespace-nowrap cursor-pointer",
                        children: "Subscribe"
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function U2() {
    const [i,l] = U.useState(null)
      , [r,u] = U.useState("")
      , f = [{
        title: "Products",
        faqs: pp.slice(0, 3)
    }, {
        title: "Shipping & Returns",
        faqs: [{
            id: 7,
            question: "What are your shipping options?",
            answer: "We offer free standard shipping on orders over $50 within the continental US. Standard shipping takes 3-5 business days. Express shipping (1-2 business days) is available for an additional fee at checkout."
        }, {
            id: 8,
            question: "Do you ship internationally?",
            answer: "Currently, we only ship within the United States. We are working on expanding our international shipping options. Please check back soon or contact us for updates."
        }, {
            id: 9,
            question: "What is your return policy?",
            answer: "We offer a 30-day money-back guarantee. If you are not satisfied with your purchase, contact us within 30 days of delivery for a full refund. Products must be in original condition with at least 50% remaining."
        }]
    }, {
        title: "Safety & Ingredients",
        faqs: [{
            id: 10,
            question: "Are your products FDA approved?",
            answer: "Dietary supplements do not require FDA approval. However, our products are manufactured in FDA-registered facilities that follow Good Manufacturing Practices (GMP). All ingredients are third-party tested for purity and safety."
        }, {
            id: 11,
            question: "Are there any side effects?",
            answer: "Our products are made with natural ingredients and are generally well-tolerated. However, some people may experience mild digestive discomfort when first starting. If you experience any adverse reactions, discontinue use and consult your healthcare provider."
        }, {
            id: 12,
            question: "Can I take these products if I am pregnant or nursing?",
            answer: "We recommend consulting with your healthcare provider before taking any supplements during pregnancy or while nursing. Some ingredients may not be suitable during these periods."
        }]
    }, {
        title: "Orders & Payment",
        faqs: [{
            id: 13,
            question: "What payment methods do you accept?",
            answer: "We accept all major credit cards (Visa, Mastercard, American Express, Discover), PayPal, and Apple Pay. All transactions are processed securely through encrypted payment gateways."
        }, {
            id: 14,
            question: "Can I modify or cancel my order?",
            answer: "Orders can be modified or cancelled within 2 hours of placement. After that, orders are processed and shipped quickly. Please contact our customer service team immediately if you need to make changes."
        }, {
            id: 15,
            question: "Do you offer discounts or promotions?",
            answer: "Yes! We regularly offer promotions and discounts. Subscribe to our newsletter to receive exclusive offers, and check our website for current promotions. We also offer bundle discounts and a rewards program for loyal customers."
        }]
    }];
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("section", {
            className: "pt-32 pb-20 bg-gradient-to-b from-teal-50 to-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "max-w-3xl mx-auto text-center",
                    children: [o.jsx("h1", {
                        className: "text-5xl md:text-6xl font-bold text-gray-900 mb-6",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Frequently Asked Questions"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 leading-relaxed mb-8",
                        children: "Find answers to common questions about our products, shipping, and natural wellness solutions."
                    }), o.jsxs("div", {
                        className: "relative max-w-2xl mx-auto",
                        children: [o.jsx("input", {
                            type: "text",
                            value: r,
                            onChange: d => u(d.target.value),
                            placeholder: "Search for answers...",
                            className: "w-full px-6 py-4 pl-14 bg-white border border-gray-300 rounded-full text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm shadow-sm"
                        }), o.jsx("i", {
                            className: "ri-search-line absolute left-5 top-1/2 -translate-y-1/2 text-xl text-gray-400"
                        })]
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-16",
            children: o.jsx("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8",
                children: f.map( (d, m) => o.jsxs("div", {
                    className: "mb-16",
                    children: [o.jsx("h2", {
                        className: "text-3xl font-bold text-gray-900 mb-8",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: d.title
                    }), o.jsx("div", {
                        className: "space-y-4",
                        children: d.faqs.map(h => o.jsxs("div", {
                            className: "border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm",
                            children: [o.jsxs("button", {
                                onClick: () => l(i === h.id ? null : h.id),
                                className: "w-full px-6 py-5 flex items-center justify-between text-left hover:bg-stone-50 transition-colors cursor-pointer",
                                children: [o.jsx("h4", {
                                    className: "text-base font-semibold text-gray-900 pr-4",
                                    children: h.question
                                }), o.jsx("i", {
                                    className: `ri-${i === h.id ? "subtract" : "add"}-line text-xl text-teal-600 flex-shrink-0`
                                })]
                            }), i === h.id && o.jsx("div", {
                                className: "px-6 pb-5 border-t border-gray-100",
                                children: o.jsx("p", {
                                    className: "text-sm text-gray-600 leading-relaxed pt-4",
                                    children: h.answer
                                })
                            })]
                        }, h.id))
                    })]
                }, m))
            })
        }), o.jsx("section", {
            className: "py-20 bg-teal-50",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8 text-center",
                children: [o.jsx("div", {
                    className: "w-16 h-16 mx-auto mb-6 bg-teal-600 rounded-full flex items-center justify-center",
                    children: o.jsx("i", {
                        className: "ri-customer-service-2-line text-3xl text-white"
                    })
                }), o.jsx("h2", {
                    className: "text-3xl md:text-4xl font-bold text-gray-900 mb-4",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Still Have Questions?"
                }), o.jsx("p", {
                    className: "text-base text-gray-600 mb-8 leading-relaxed",
                    children: "Our wellness team is here to help. Contact us and we will get back to you within 24 hours."
                }), o.jsxs("div", {
                    className: "flex flex-col sm:flex-row gap-4 justify-center",
                    children: [o.jsxs("a", {
                        href: "/contact",
                        className: "inline-flex items-center justify-center px-8 py-4 bg-teal-600 text-white font-semibold rounded-full hover:bg-teal-700 transition-all shadow-lg hover:shadow-xl whitespace-nowrap cursor-pointer",
                        children: ["Contact Support", o.jsx("i", {
                            className: "ri-arrow-right-line ml-2"
                        })]
                    }), o.jsxs("a", {
                        href: "mailto:support@naturalwellness.com",
                        className: "inline-flex items-center justify-center px-8 py-4 bg-transparent border-2 border-gray-900 text-gray-900 font-semibold rounded-full hover:bg-gray-900 hover:text-white transition-all whitespace-nowrap cursor-pointer",
                        children: [o.jsx("i", {
                            className: "ri-mail-line mr-2"
                        }), "Email Us"]
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function q2() {
    const [i,l] = U.useState({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: ""
    })
      , r = async f => {
        f.preventDefault();
        const d = f.currentTarget
          , m = new FormData(d);
        try {
            (await fetch("https://.ai/api/form/d6nk5h14a3uojp5fh88g", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams(m).toString()
            })).ok ? (alert("Thank you for contacting us! We will get back to you within 24 hours."),
            l({
                name: "",
                email: "",
                phone: "",
                subject: "",
                message: ""
            }),
            d.reset()) : alert("Something went wrong. Please try again.")
        } catch {
            alert("Failed to send message. Please try again.")
        }
    }
      , u = f => {
        l({
            ...i,
            [f.target.name]: f.target.value
        })
    }
    ;
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("section", {
            className: "pt-32 pb-20 bg-gradient-to-b from-teal-50 to-white",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "max-w-3xl mx-auto text-center",
                    children: [o.jsx("h1", {
                        className: "text-5xl md:text-6xl font-bold text-gray-900 mb-6",
                        style: {
                            fontFamily: "Lora, serif"
                        },
                        children: "Get in Touch"
                    }), o.jsx("p", {
                        className: "text-lg text-gray-600 leading-relaxed",
                        children: "Have questions about our products or need wellness advice? Our team is here to help you on your natural health journey."
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-16",
            children: o.jsx("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: o.jsxs("div", {
                    className: "grid grid-cols-1 lg:grid-cols-3 gap-12",
                    children: [o.jsxs("div", {
                        className: "lg:col-span-1",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-6",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Contact Information"
                        }), o.jsxs("div", {
                            className: "space-y-6",
                            children: [o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "w-12 h-12 flex-shrink-0 bg-teal-100 rounded-full flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-mail-line text-xl text-teal-600"
                                    })
                                }), o.jsxs("div", {
                                    children: [o.jsx("h3", {
                                        className: "text-sm font-semibold text-gray-900 mb-1",
                                        children: "Email"
                                    }), o.jsx("a", {
                                        href: "mailto:support@naturalwellness.com",
                                        className: "text-sm text-gray-600 hover:text-teal-600 cursor-pointer",
                                        children: "support@naturalwellness.com"
                                    })]
                                })]
                            }), o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "w-12 h-12 flex-shrink-0 bg-teal-100 rounded-full flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-phone-line text-xl text-teal-600"
                                    })
                                }), o.jsxs("div", {
                                    children: [o.jsx("h3", {
                                        className: "text-sm font-semibold text-gray-900 mb-1",
                                        children: "Phone"
                                    }), o.jsx("a", {
                                        href: "tel:+18005551234",
                                        className: "text-sm text-gray-600 hover:text-teal-600 cursor-pointer",
                                        children: "1-800-555-1234"
                                    }), o.jsx("p", {
                                        className: "text-xs text-gray-500 mt-1",
                                        children: "Mon-Fri, 9am-6pm EST"
                                    })]
                                })]
                            }), o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "w-12 h-12 flex-shrink-0 bg-teal-100 rounded-full flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-map-pin-line text-xl text-teal-600"
                                    })
                                }), o.jsxs("div", {
                                    children: [o.jsx("h3", {
                                        className: "text-sm font-semibold text-gray-900 mb-1",
                                        children: "Address"
                                    }), o.jsxs("p", {
                                        className: "text-sm text-gray-600",
                                        children: ["123 Wellness Way", o.jsx("br", {}), "Portland, OR 97201", o.jsx("br", {}), "United States"]
                                    })]
                                })]
                            }), o.jsxs("div", {
                                className: "flex gap-4",
                                children: [o.jsx("div", {
                                    className: "w-12 h-12 flex-shrink-0 bg-teal-100 rounded-full flex items-center justify-center",
                                    children: o.jsx("i", {
                                        className: "ri-time-line text-xl text-teal-600"
                                    })
                                }), o.jsxs("div", {
                                    children: [o.jsx("h3", {
                                        className: "text-sm font-semibold text-gray-900 mb-1",
                                        children: "Business Hours"
                                    }), o.jsxs("p", {
                                        className: "text-sm text-gray-600",
                                        children: ["Monday - Friday: 9am - 6pm", o.jsx("br", {}), "Saturday: 10am - 4pm", o.jsx("br", {}), "Sunday: Closed"]
                                    })]
                                })]
                            })]
                        }), o.jsxs("div", {
                            className: "mt-8 pt-8 border-t border-gray-200",
                            children: [o.jsx("h3", {
                                className: "text-sm font-semibold text-gray-900 mb-4",
                                children: "Follow Us"
                            }), o.jsxs("div", {
                                className: "flex gap-3",
                                children: [o.jsx("a", {
                                    href: "#",
                                    className: "w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors cursor-pointer",
                                    children: o.jsx("i", {
                                        className: "ri-facebook-fill text-lg"
                                    })
                                }), o.jsx("a", {
                                    href: "#",
                                    className: "w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors cursor-pointer",
                                    children: o.jsx("i", {
                                        className: "ri-instagram-line text-lg"
                                    })
                                }), o.jsx("a", {
                                    href: "#",
                                    className: "w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors cursor-pointer",
                                    children: o.jsx("i", {
                                        className: "ri-twitter-x-line text-lg"
                                    })
                                }), o.jsx("a", {
                                    href: "#",
                                    className: "w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center hover:bg-teal-600 hover:text-white transition-colors cursor-pointer",
                                    children: o.jsx("i", {
                                        className: "ri-pinterest-fill text-lg"
                                    })
                                })]
                            })]
                        })]
                    }), o.jsx("div", {
                        className: "lg:col-span-2",
                        children: o.jsxs("div", {
                            className: "bg-stone-50 rounded-2xl p-8 lg:p-10",
                            children: [o.jsx("h2", {
                                className: "text-2xl font-bold text-gray-900 mb-6",
                                style: {
                                    fontFamily: "Lora, serif"
                                },
                                children: "Send Us a Message"
                            }), o.jsxs("form", {
                                id: "contact_form",
                                "data--form": !0,
                                onSubmit: r,
                                className: "space-y-6",
                                children: [o.jsxs("div", {
                                    className: "grid grid-cols-1 md:grid-cols-2 gap-6",
                                    children: [o.jsxs("div", {
                                        children: [o.jsx("label", {
                                            htmlFor: "name",
                                            className: "block text-sm font-semibold text-gray-900 mb-2",
                                            children: "Full Name *"
                                        }), o.jsx("input", {
                                            type: "text",
                                            id: "name",
                                            name: "name",
                                            value: i.name,
                                            onChange: u,
                                            required: !0,
                                            className: "w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm",
                                            placeholder: "John Doe"
                                        })]
                                    }), o.jsxs("div", {
                                        children: [o.jsx("label", {
                                            htmlFor: "email",
                                            className: "block text-sm font-semibold text-gray-900 mb-2",
                                            children: "Email Address *"
                                        }), o.jsx("input", {
                                            type: "email",
                                            id: "email",
                                            name: "email",
                                            value: i.email,
                                            onChange: u,
                                            required: !0,
                                            className: "w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm",
                                            placeholder: "john@example.com"
                                        })]
                                    })]
                                }), o.jsxs("div", {
                                    className: "grid grid-cols-1 md:grid-cols-2 gap-6",
                                    children: [o.jsxs("div", {
                                        children: [o.jsx("label", {
                                            htmlFor: "phone",
                                            className: "block text-sm font-semibold text-gray-900 mb-2",
                                            children: "Phone Number"
                                        }), o.jsx("input", {
                                            type: "tel",
                                            id: "phone",
                                            name: "phone",
                                            value: i.phone,
                                            onChange: u,
                                            className: "w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm",
                                            placeholder: "(555) 123-4567"
                                        })]
                                    }), o.jsxs("div", {
                                        children: [o.jsx("label", {
                                            htmlFor: "subject",
                                            className: "block text-sm font-semibold text-gray-900 mb-2",
                                            children: "Subject *"
                                        }), o.jsxs("select", {
                                            id: "subject",
                                            name: "subject",
                                            value: i.subject,
                                            onChange: u,
                                            required: !0,
                                            className: "w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm cursor-pointer",
                                            children: [o.jsx("option", {
                                                value: "",
                                                children: "Select a subject"
                                            }), o.jsx("option", {
                                                value: "product-inquiry",
                                                children: "Product Inquiry"
                                            }), o.jsx("option", {
                                                value: "order-status",
                                                children: "Order Status"
                                            }), o.jsx("option", {
                                                value: "wellness-advice",
                                                children: "Wellness Advice"
                                            }), o.jsx("option", {
                                                value: "shipping",
                                                children: "Shipping & Returns"
                                            }), o.jsx("option", {
                                                value: "other",
                                                children: "Other"
                                            })]
                                        })]
                                    })]
                                }), o.jsxs("div", {
                                    children: [o.jsx("label", {
                                        htmlFor: "message",
                                        className: "block text-sm font-semibold text-gray-900 mb-2",
                                        children: "Message *"
                                    }), o.jsx("textarea", {
                                        id: "message",
                                        name: "message",
                                        value: i.message,
                                        onChange: u,
                                        required: !0,
                                        maxLength: 500,
                                        rows: 6,
                                        className: "w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm resize-none",
                                        placeholder: "Tell us how we can help you..."
                                    }), o.jsx("p", {
                                        className: "text-xs text-gray-500 mt-1",
                                        children: "Maximum 500 characters"
                                    })]
                                }), o.jsxs("button", {
                                    type: "submit",
                                    className: "w-full px-8 py-4 bg-teal-600 text-white font-semibold rounded-lg hover:bg-teal-700 transition-all shadow-md hover:shadow-lg whitespace-nowrap cursor-pointer",
                                    children: ["Send Message", o.jsx("i", {
                                        className: "ri-send-plane-line ml-2"
                                    })]
                                })]
                            })]
                        })
                    })]
                })
            })
        }), o.jsx("section", {
            className: "py-16 bg-stone-50",
            children: o.jsxs("div", {
                className: "max-w-7xl mx-auto px-6 lg:px-8",
                children: [o.jsx("h2", {
                    className: "text-3xl font-bold text-gray-900 mb-8 text-center",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Visit Our Store"
                }), o.jsx("div", {
                    className: "rounded-2xl overflow-hidden shadow-lg h-96",
                    children: o.jsx("iframe", {
                        src: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2795.2571156050084!2d-122.67648668444238!3d45.52306997910164!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x5495a0b4b3b3b3b3%3A0x1234567890abcdef!2sPortland%2C%20OR!5e0!3m2!1sen!2sus!4v1234567890123!5m2!1sen!2sus",
                        width: "100%",
                        height: "100%",
                        style: {
                            border: 0
                        },
                        allowFullScreen: !0,
                        loading: "lazy",
                        referrerPolicy: "no-referrer-when-downgrade",
                        title: "Store Location"
                    })
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function H2() {
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("div", {
            className: "pt-32 pb-20",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8",
                children: [o.jsx("h1", {
                    className: "text-5xl font-bold text-gray-900 mb-6",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Privacy Policy"
                }), o.jsx("p", {
                    className: "text-sm text-gray-600 mb-12",
                    children: "Last updated: January 15, 2024"
                }), o.jsxs("div", {
                    className: "prose prose-lg max-w-none",
                    children: [o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Introduction"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "At NaturalWellness, we are committed to protecting your privacy and ensuring the security of your personal information. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website or make a purchase from us."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Information We Collect"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We collect information that you provide directly to us, including:"
                        }), o.jsxs("ul", {
                            className: "list-disc pl-6 space-y-2 text-base text-gray-700 mb-4",
                            children: [o.jsx("li", {
                                children: "Name, email address, phone number, and shipping address"
                            }), o.jsx("li", {
                                children: "Payment information (processed securely through our payment providers)"
                            }), o.jsx("li", {
                                children: "Order history and preferences"
                            }), o.jsx("li", {
                                children: "Communications with our customer service team"
                            }), o.jsx("li", {
                                children: "Newsletter subscription preferences"
                            })]
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "How We Use Your Information"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We use the information we collect to:"
                        }), o.jsxs("ul", {
                            className: "list-disc pl-6 space-y-2 text-base text-gray-700 mb-4",
                            children: [o.jsx("li", {
                                children: "Process and fulfill your orders"
                            }), o.jsx("li", {
                                children: "Communicate with you about your orders and account"
                            }), o.jsx("li", {
                                children: "Send you marketing communications (with your consent)"
                            }), o.jsx("li", {
                                children: "Improve our products and services"
                            }), o.jsx("li", {
                                children: "Prevent fraud and enhance security"
                            }), o.jsx("li", {
                                children: "Comply with legal obligations"
                            })]
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Information Sharing"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We do not sell your personal information. We may share your information with:"
                        }), o.jsxs("ul", {
                            className: "list-disc pl-6 space-y-2 text-base text-gray-700 mb-4",
                            children: [o.jsx("li", {
                                children: "Service providers who assist with order fulfillment, payment processing, and shipping"
                            }), o.jsx("li", {
                                children: "Marketing partners (only with your explicit consent)"
                            }), o.jsx("li", {
                                children: "Law enforcement when required by law"
                            })]
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Data Security"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction. However, no method of transmission over the internet is 100% secure."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Your Rights"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "You have the right to:"
                        }), o.jsxs("ul", {
                            className: "list-disc pl-6 space-y-2 text-base text-gray-700 mb-4",
                            children: [o.jsx("li", {
                                children: "Access and receive a copy of your personal information"
                            }), o.jsx("li", {
                                children: "Correct inaccurate information"
                            }), o.jsx("li", {
                                children: "Request deletion of your information"
                            }), o.jsx("li", {
                                children: "Opt-out of marketing communications"
                            }), o.jsx("li", {
                                children: "Object to processing of your information"
                            })]
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Cookies"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We use cookies and similar tracking technologies to enhance your browsing experience, analyze site traffic, and understand where our visitors are coming from. You can control cookies through your browser settings."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Contact Us"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "If you have questions about this Privacy Policy or our data practices, please contact us at:"
                        }), o.jsxs("p", {
                            className: "text-base text-gray-700 leading-relaxed",
                            children: ["Email: privacy@naturalwellness.com", o.jsx("br", {}), "Phone: 1-800-555-1234", o.jsx("br", {}), "Address: 123 Wellness Way, Portland, OR 97201"]
                        })]
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
function B2() {
    return o.jsxs("div", {
        className: "min-h-screen bg-white",
        style: {
            fontFamily: "Inter, sans-serif"
        },
        children: [o.jsx(Ft, {}), o.jsx("div", {
            className: "pt-32 pb-20",
            children: o.jsxs("div", {
                className: "max-w-4xl mx-auto px-6 lg:px-8",
                children: [o.jsx("h1", {
                    className: "text-5xl font-bold text-gray-900 mb-6",
                    style: {
                        fontFamily: "Lora, serif"
                    },
                    children: "Terms & Conditions"
                }), o.jsx("p", {
                    className: "text-sm text-gray-600 mb-12",
                    children: "Last updated: January 15, 2024"
                }), o.jsxs("div", {
                    className: "prose prose-lg max-w-none",
                    children: [o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Agreement to Terms"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "By accessing and using the NaturalWellness website, you accept and agree to be bound by these Terms and Conditions. If you do not agree to these terms, please do not use our website or purchase our products."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Product Information"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We strive to provide accurate product descriptions and images. However, we do not warrant that product descriptions, images, or other content are accurate, complete, reliable, current, or error-free. All products are subject to availability."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Orders and Payment"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "By placing an order, you agree to provide current, complete, and accurate purchase information. We reserve the right to refuse or cancel any order for any reason, including product availability, errors in pricing, or suspected fraud."
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "All prices are in USD and are subject to change without notice. Payment must be received before order processing."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Shipping and Delivery"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We ship to addresses within the United States. Shipping times are estimates and not guaranteed. We are not responsible for delays caused by shipping carriers or customs."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Returns and Refunds"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We offer a 30-day money-back guarantee on all products. To be eligible for a return:"
                        }), o.jsxs("ul", {
                            className: "list-disc pl-6 space-y-2 text-base text-gray-700 mb-4",
                            children: [o.jsx("li", {
                                children: "Products must be returned within 30 days of delivery"
                            }), o.jsx("li", {
                                children: "Products must be in original condition with at least 50% remaining"
                            }), o.jsx("li", {
                                children: "Original packaging must be included"
                            }), o.jsx("li", {
                                children: "Proof of purchase is required"
                            })]
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Health Disclaimer"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "Our products are dietary supplements and are not intended to diagnose, treat, cure, or prevent any disease. Statements regarding our products have not been evaluated by the FDA. Always consult with a healthcare professional before starting any new supplement regimen."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Intellectual Property"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "All content on this website, including text, graphics, logos, images, and software, is the property of NaturalWellness and is protected by copyright and trademark laws. You may not reproduce, distribute, or create derivative works without our express written permission."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Limitation of Liability"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "To the fullest extent permitted by law, NaturalWellness shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of our products or website."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Changes to Terms"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "We reserve the right to modify these Terms and Conditions at any time. Changes will be effective immediately upon posting to the website. Your continued use of the website after changes constitutes acceptance of the modified terms."
                        })]
                    }), o.jsxs("section", {
                        className: "mb-12",
                        children: [o.jsx("h2", {
                            className: "text-2xl font-bold text-gray-900 mb-4",
                            style: {
                                fontFamily: "Lora, serif"
                            },
                            children: "Contact Information"
                        }), o.jsx("p", {
                            className: "text-base text-gray-700 leading-relaxed mb-4",
                            children: "For questions about these Terms and Conditions, please contact us:"
                        }), o.jsxs("p", {
                            className: "text-base text-gray-700 leading-relaxed",
                            children: ["Email: legal@naturalwellness.com", o.jsx("br", {}), "Phone: 1-800-555-1234", o.jsx("br", {}), "Address: 123 Wellness Way, Portland, OR 97201"]
                        })]
                    })]
                })]
            })
        }), o.jsx(Jt, {})]
    })
}
const xp = [{
    path: "/",
    element: o.jsx(R2, {})
}, {
    path: "/shop",
    element: o.jsx(L2, {})
}, {
    path: "/product/:id",
    element: o.jsx(M2, {})
}, {
    path: "/about",
    element: o.jsx(D2, {})
}, {
    path: "/benefits",
    element: o.jsx(z2, {})
}, {
    path: "/blog",
    element: o.jsx(xg, {})
}, {
    path: "/blog/:id",
    element: o.jsx(xg, {})
}, {
    path: "/faq",
    element: o.jsx(U2, {})
}, {
    path: "/contact",
    element: o.jsx(q2, {})
}, {
    path: "/privacy",
    element: o.jsx(H2, {})
}, {
    path: "/terms",
    element: o.jsx(B2, {})
}, {
    path: "*",
    element: o.jsx(A2, {})
}]
  , k2 = Object.freeze(Object.defineProperty({
    __proto__: null,
    default: xp
}, Symbol.toStringTag, {
    value: "Module"
}));
let yp;
const G2 = new Promise(i => {
    yp = i
}
);
function vp() {
    const i = Ub(xp)
      , l = rp();
    return U.useEffect( () => {
        window.REACT_APP_NAVIGATE = l,
        yp(window.REACT_APP_NAVIGATE)
    }
    ),
    i
}
const Y2 = Object.freeze(Object.defineProperty({
    __proto__: null,
    AppRoutes: vp,
    navigatePromise: G2
}, Symbol.toStringTag, {
    value: "Module"
}));
function V2() {
    return o.jsx(Ov, {
        i18n: tt,
        children: o.jsx(v2, {
            basename: "/preview/cc372110-ccb4-40fa-8d9a-04a03a6c45ae/7126352",
            children: o.jsx(vp, {})
        })
    })
}
Iv.createRoot(document.getElementById("root")).render(o.jsx(U.StrictMode, {
    children: o.jsx(V2, {})
}));
//# sourceMappingURL=index-BUT0hO4c.js.map
