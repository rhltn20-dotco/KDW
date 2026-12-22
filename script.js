document.documentElement.className = 'js pre';
var root = document.documentElement;
var mobileQuery = window.matchMedia('(max-width: 820px)');
var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(s) { return document.querySelector(s); }
function $$(s) { return [].slice.call(document.querySelectorAll(s)); }
function isMobile() { return window.FORCE_MOBILE || mobileQuery.matches; }
var bar = $('.bar');
function updateBar() {
    var max = Math.max(1, root.scrollHeight - innerHeight);
    bar.style.transform = 'scaleX(' + (scrollY / max) + ')';
}
var logo = $('.logo');
var introRunning = false;
function preventScroll(e) {
    if (introRunning) e.preventDefault();
}
addEventListener('wheel', preventScroll, { passive: false });
addEventListener('touchmove', preventScroll, { passive: false });
addEventListener('keydown', function (e) {
    var keys = [' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'];
    if (introRunning && keys.indexOf(e.key) > -1) e.preventDefault();
});
function finishIntro() {
    introRunning = false;
    document.body.classList.add('ready');
    startBlink();
}
function startIntro() {
    root.classList.remove('pre');
    if (reduceMotion) {
        finishIntro();
        return;
    }
    introRunning = true;
    var sx = (document.body.clientWidth * 0.94) / logo.offsetWidth;
    var sy = (innerHeight * 0.9) / logo.offsetHeight;
    var box = logo.getBoundingClientRect();
    var ty = innerHeight / 2 - (box.top + box.height / 2);
    logo.style.transition = 'none';
    logo.style.setProperty('--sx', sx);
    logo.style.setProperty('--sy', sy);
    logo.style.setProperty('--ty', ty + 'px');
    void logo.offsetWidth;
    setTimeout(function () {
        logo.style.transition = '';
        logo.style.setProperty('--sx', 1);
        logo.style.setProperty('--sy', 1);
        logo.style.setProperty('--ty', '0px');
        setTimeout(finishIntro, 960);
    }, 1000);
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);
Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise(function (r) { setTimeout(r, 1500); })
]).then(function () { requestAnimationFrame(startIntro); });
var pointerX = innerWidth / 2;
var pointerY = innerHeight / 2;
var lastMove = 0;
var pressed = false;
['pointermove', 'pointerdown'].forEach(function (name) {
    addEventListener(name, function (e) {
        if (isMobile()) {
            if (name === 'pointerdown') pressed = true;
            if (!pressed) return;
        }
        pointerX = e.clientX;
        pointerY = e.clientY;
        lastMove = Date.now();
    });
});
['pointerup', 'pointercancel'].forEach(function (name) {
    addEventListener(name, function () { pressed = false; });
});
var eyes = $$('.eye');
function lookAround() {
    var idle = Date.now() - lastMove > 3500 || (isMobile() && !pressed);
    eyes.forEach(function (eye) {
        var r = eye.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var dx = pointerX - (r.left + r.width / 2);
        var dy = pointerY - (r.top + r.height / 2);
        var d = Math.sqrt(dx * dx + dy * dy) || 1;
        var move = Math.min(d, 180) / 180 * r.width * 0.2;
        var goalX = idle ? 0 : dx / d * move;
        var goalY = idle ? 0 : dy / d * move;
        eye._x = (eye._x || 0) + (goalX - (eye._x || 0)) * 0.15;
        eye._y = (eye._y || 0) + (goalY - (eye._y || 0)) * 0.15;
        eye.firstElementChild.style.transform = 'translate(' + eye._x + 'px,' + eye._y + 'px)';
    });
    requestAnimationFrame(lookAround);
}
if (!reduceMotion) lookAround();
function blinkOnce(eye) {
    eye.classList.add('bk');
    setTimeout(function () { eye.classList.remove('bk'); }, 170);
}
function randomBlink(eye) {
    setTimeout(function () {
        blinkOnce(eye);
        randomBlink(eye);
    }, 4000 + Math.random() * 6000);
}
function startBlink() {
    var logoEyes = $$('.logo .eye');
    logoEyes.forEach(function (eye, i) {
        setTimeout(function () { blinkOnce(eye); }, 500 + i * 380);
    });
    setTimeout(function () { logoEyes.forEach(randomBlink); }, 2300);
}
var pairEyes = $$('.fpair .eye');
function pairBlink() {
    setTimeout(function () {
        pairEyes.forEach(blinkOnce);
        pairBlink();
    }, 4000 + Math.random() * 6000);
}
setTimeout(pairBlink, 1500 + Math.random() * 2500);
var menu = $$('.mlist a');
var clips = $$('.mnav .mv');
var desc = $('.mdesc');
var current = 0;
var shown = -1;
var lastWheel = 0;
function renderVideo() {
    menu.forEach(function (a, i) {
        var d = i - current;
        var ab = Math.abs(d);
        a.style.transform = 'translateY(calc(-50% + ' + (d * 58) + 'px)) scale(' + (1.18 - Math.min(ab, 1) * 0.22) + ')';
        a.style.opacity = Math.max(0.2, 1 - ab * 0.7);
    });
    clips.forEach(function (c, i) {
        c.classList.toggle('on', i === current);
        c.classList.toggle('past', i < current);
    });
    if (shown !== current) {
        var first = shown < 0;
        shown = current;
        var a = menu[current];
        var put = function () {
            desc.innerHTML = '<span>' + a.dataset.tag + '</span><p>' + a.dataset.desc + '</p>';
            desc.style.opacity = 1;
        };
        if (first) { put(); } else { desc.style.opacity = 0; setTimeout(put, 170); }
    }
}
var wheelLock = false;
var wheelTimer;
var videoBox = $('#video');
videoBox.addEventListener('wheel', function (e) {
    var box = videoBox.getBoundingClientRect();
    if (e.clientX > box.left + box.width * 0.45) return;
    if (Math.abs(box.top) > innerHeight * 0.4) return;
    var d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.deltaMode === 1) d *= 16;
    if (Math.abs(d) < 3) return;
    if (!wheelLock) {
        var next = current + (d > 0 ? 1 : -1);
        if (next < 0 || next >= menu.length) return;
        current = next;
        renderVideo();
        wheelLock = true;
    }
    e.preventDefault();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(function () { wheelLock = false; }, 180);
}, { passive: false });
menu.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
        e.preventDefault();
        current = i;
        renderVideo();
    });
});
renderVideo();
var slides = $$('.mslide');
var slideNow = 1;
var minfo = $('.minfo');
function renderSlide() {
    var n = slides.length;
    slides.forEach(function (s, i) {
        var pos = (i - slideNow + n) % n;
        s.classList.toggle('on', pos === 0);
        s.classList.toggle('rt', pos === 1);
        s.classList.toggle('lf', pos === n - 1);
    });
    var s = slides[slideNow];
    minfo.querySelector('b').textContent = s.dataset.title;
    minfo.querySelector('span').textContent = s.dataset.sub;
    minfo.querySelector('p').textContent = s.dataset.desc;
}
function moveSlide(n) {
    slideNow = (slideNow + n + slides.length) % slides.length;
    renderSlide();
}
$('#mprev').addEventListener('click', function () { moveSlide(-1); });
$('#mnext').addEventListener('click', function () { moveSlide(1); });
var slideBox = $('.mscreen');
var downX = 0, downY = 0, tracking = false, swiped = false;
function swipeStart(x, y) {
    downX = x;
    downY = y;
    tracking = true;
    swiped = false;
}
function swipeEnd(x, y) {
    if (!tracking) return;
    tracking = false;
    var dx = x - downX;
    var dy = y - downY;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
        swiped = true;
        moveSlide(dx < 0 ? 1 : -1);
    }
}
slideBox.addEventListener('touchstart', function (e) {
    swipeStart(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: true });
['touchend', 'touchcancel'].forEach(function (name) {
    slideBox.addEventListener(name, function (e) {
        swipeEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
    }, { passive: true });
});
slideBox.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') swipeStart(e.clientX, e.clientY);
});
slideBox.addEventListener('pointerup', function (e) {
    if (e.pointerType === 'mouse') swipeEnd(e.clientX, e.clientY);
});
slideBox.addEventListener('dragstart', function (e) { e.preventDefault(); });
slideBox.addEventListener('click', function (e) {
    if (swiped) { e.preventDefault(); swiped = false; }
}, true);
renderSlide();
var items = $$('.witem');
function moveWork() {
    var inner;
    if (isMobile() || reduceMotion) {
        items.forEach(function (item) { item.firstElementChild.style.transform = ''; item.firstElementChild.style.opacity = ''; });
        return;
    }
    var centerY = innerHeight / 2;
    var width = document.body.clientWidth;
    var shift = width * 1.5;
    items.forEach(function (item, idx) {
        var r = item.getBoundingClientRect();
        var t = (r.top + r.height / 2 - centerY) / innerHeight;
        t = Math.max(-1.3, Math.min(1.3, t));
        var far = Math.min(1, Math.abs(t) * 1.6);
        inner = item.firstElementChild;
        inner.style.transform = 'translateX(' + (t * (idx === 0 && t > 0 ? shift * 0.55 : shift)).toFixed(1) + 'px) scale(' + (1 - 0.05 * far).toFixed(3) + ')';
        inner.style.opacity = 1 - 0.35 * far;
    });
}
var photos = $$('.pho');
var photoNow = 0;
setInterval(function () {
    photos[photoNow].classList.remove('on');
    photoNow = (photoNow + 1) % photos.length;
    photos[photoNow].classList.add('on');
}, 3000);
var chip = $('.chip');
document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    chip.style.transform = 'translate(' + (e.clientX + 18) + 'px,' + (e.clientY + 20) + 'px)';
    var target = e.target.closest ? e.target.closest('[data-chip]') : null;
    if (target) {
        chip.textContent = target.getAttribute('data-chip');
        chip.classList.add('on');
    } else {
        chip.classList.remove('on');
    }
});
var pet = $('.pet');
if (!isMobile()) initPet();
function initPet() {
    var wrap = $('.pwrap');
    var box = $('.pbox');
    var bubble = $('.pbub');
    var petEye = pet.querySelector('.eye');
    var px = -80, py = innerHeight - 90;
    var sx = px, sy = py;
    var gx = px, gy = py;
    var lastAct = Date.now();
    var lastTime = performance.now();
    var lastCollect = 0, lastPick = 0;
    var dirty = true, begun = false;
    var blocks = [];
    var said = {};
    var bubbleTimer;
    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
    function dist(ax, ay, bx, by) { return Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by)); }
    function wake() { lastAct = Date.now(); pet.classList.remove('zz'); }
    function say(text) {
        bubble.textContent = text;
        bubble.classList.add('on');
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(function () { bubble.classList.remove('on'); }, 2800);
    }
    var candidates = [];
    $$('h3,p,span,a,b,em,button,.mthumb,.wpic,.photo').forEach(function (el) {
        if (el.closest('.pet') || el.closest('.chip') || el.closest('.bar')) return;
        var media = el.classList.contains('mthumb') || el.classList.contains('wpic') || el.classList.contains('photo');
        if (!media) {
            if (el.closest('.mthumb') || el.closest('.wpic') || el.closest('.photo')) return;
            var hasText = false;
            for (var n = el.firstChild; n; n = n.nextSibling) {
                if (n.nodeType === 3 && n.nodeValue.trim()) { hasText = true; break; }
            }
            if (!hasText) return;
        }
        candidates.push(el);
    });
    function collectBlocks() {
        blocks = [];
        candidates.forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.width < 2 || r.bottom < -50 || r.top > innerHeight + 50) return;
            blocks.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
        });
    }
    function isFree(cx, cy) {
        var l = cx - 32, t = cy - 32, r = cx + 32, b = cy + 32;
        if (l < 4 || t < 4 || r > innerWidth - 4 || b > innerHeight - 4) return false;
        for (var i = 0; i < blocks.length; i++) {
            var o = blocks[i];
            if (l < o.r + 4 && r > o.l - 4 && t < o.b + 4 && b > o.t - 4) return false;
        }
        return true;
    }
    function isOverText(x, y) {
        var l = x + 10, t = y + 10, r = x + 50, b = y + 50;
        for (var i = 0; i < blocks.length; i++) {
            var o = blocks[i];
            if (l < o.r && r > o.l && t < o.b && b > o.t) return true;
        }
        return false;
    }
    function pickSpot() {
        var cx0 = gx + 30, cy0 = gy + 30;
        var d0 = dist(cx0, cy0, pointerX, pointerY);
        if (isFree(cx0, cy0) && d0 < 240 && d0 > 50) return;
        var prefX = pointerX - 60, prefY = pointerY + 64;
        var best = null, bestD = 1e9;
        function tryPoint(cx, cy) {
            if (!isFree(cx, cy)) return;
            var d = dist(cx, cy, prefX, prefY);
            if (d < bestD) { bestD = d; best = [cx, cy]; }
        }
        tryPoint(prefX, prefY);
        [64, 100, 140, 190, 250].forEach(function (radius) {
            for (var k = 0; k < 16; k++) {
                var ang = k * Math.PI / 8;
                tryPoint(pointerX + Math.cos(ang) * radius, pointerY + Math.sin(ang) * radius);
            }
        });
        if (best) { gx = best[0] - 30; gy = best[1] - 30; }
    }
    function burst(x, y) {
        for (var i = 0; i < 6; i++) {
            (function () {
                var dot = document.createElement('i');
                var ang = Math.random() * 6.28;
                var d = 22 + Math.random() * 26;
                dot.style.cssText = 'position:fixed;left:' + x + 'px;top:' + y + 'px;width:6px;height:6px;border-radius:50%;background:#d9411e;pointer-events:none;z-index:70';
                document.body.appendChild(dot);
                dot.animate([
                    { transform: 'translate(0,0)', opacity: 1 },
                    { transform: 'translate(' + Math.cos(ang) * d + 'px,' + Math.sin(ang) * d + 'px)', opacity: 0 }
                ], { duration: 520, easing: 'ease-out' }).onfinish = function () { dot.remove(); };
            })();
        }
    }
    function docked() {
        return $('#video').getBoundingClientRect().top < innerHeight * 0.5;
    }
    addEventListener('pointermove', wake);
    addEventListener('scroll', function () { wake(); dirty = true; }, { passive: true });
    addEventListener('resize', function () { dirty = true; });
    addEventListener('pointerdown', function (e) {
        wake();
        burst(e.clientX, e.clientY);
        wrap.animate([{ transform: 'none' }, { transform: 'translateY(-0.55em)' }, { transform: 'scaleY(0.8)' }, { transform: 'none' }], { duration: 500 });
    });
    pet.addEventListener('click', function () {
        if (pet.classList.contains('dk')) {
            scrollTo({ top: 0, behavior: 'smooth' });
            say('맨 위로!');
        }
    });
    document.addEventListener('pointerover', function (e) {
        var onVideo = e.target.closest && e.target.closest('.mv');
        pet.classList.toggle('ex', !!onVideo);
        if (onVideo && !said.video) { said.video = 1; say('눌러 보세요, 편집한 영상이에요'); }
    });
    var lines = { video: '영상부터 보고 가세요', work: '다른 작업도 있어요', about: '어떻게 일하는지 적어 뒀어요', contact: '메일 기다리는 중이에요' };
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (list) {
            list.forEach(function (en) {
                var id = en.target.id;
                if (en.isIntersecting && !said[id] && begun) { said[id] = 1; say(lines[id]); }
            });
        }, { threshold: 0.4 });
        ['video', 'work', 'about', 'contact'].forEach(function (id) { io.observe($('#' + id)); });
    }
    setInterval(function () { blinkOnce(petEye); }, 5200);
    function loop(now) {
        var dt = Math.min(0.05, (now - lastTime) / 1000) || 0.016;
        lastTime = now;
        if (!document.body.classList.contains('ready')) {
            pet.style.opacity = 0;
            requestAnimationFrame(loop);
            return;
        }
        if (!begun) {
            begun = true;
            lastAct = Date.now();
            pet.classList.add('enter');
            setTimeout(function () { pet.classList.remove('enter'); }, 1300);
            setTimeout(function () { say('안녕하세요, 같이 구경해요'); }, 1400);
        }
        var dock = docked();
        if (dock !== pet.classList.contains('dk')) {
            pet.classList.toggle('dk', dock);
            if (dock) setTimeout(function () { say('맨 위로 가려면 저를 눌러요'); }, 900);
        }
        if (dock) {
            gx = innerWidth - 112;
            gy = innerHeight - 98;
        } else {
            if ((dirty && now - lastCollect > 120) || now - lastCollect > 600) {
                collectBlocks();
                lastCollect = now;
                dirty = false;
            }
            if (now - lastPick > 100) {
                pickSpot();
                lastPick = now;
            }
        }
        var f1 = 1 - Math.exp(-dt / 0.12);
        var f2 = 1 - Math.exp(-dt / 0.2);
        sx += (gx - sx) * f1;
        sy += (gy - sy) * f1;
        var oldX = px, oldY = py;
        px = clamp(px + (sx - px) * f2, 0, innerWidth - 60);
        py = clamp(py + (sy - py) * f2, 0, innerHeight - 70);
        var vx = (px - oldX) / (dt * 60);
        var vy = (py - oldY) / (dt * 60);
        var speed = Math.sqrt(vx * vx + vy * vy);
        var squash = Math.min(speed, 6) * 0.015;
        pet.style.transform = 'translate(' + px + 'px,' + py + 'px)';
        box.style.transform = 'rotate(' + clamp(vx * 3, -14, 14) + 'deg) scale(' + (1 + squash) + ',' + (1 - squash) + ')';
        bubble.classList.toggle('l', px > innerWidth - 210);
        pet.classList.toggle('run', speed > 0.8);
        pet.style.opacity = (!dock && isOverText(px, py)) ? 0.12 : 1;
        if (dock) pet.classList.remove('zz');
        else if (Date.now() - lastAct > 4500) pet.classList.add('zz');
        requestAnimationFrame(loop);
    }
    if (!reduceMotion) requestAnimationFrame(loop);
}
function onScroll() {
    updateBar();
    moveWork();
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();