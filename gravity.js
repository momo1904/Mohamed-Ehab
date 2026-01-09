(function () {
    let engine, runner, mouseConstraint;
    let items = [];
    let walls = [];
    let isGravityActive = false;
    let mode = 'normal'; // 'normal', 'gravity', 'antigravity'

    const toggleBtn = document.getElementById('gravity-toggle');

    function initPhysics() {
        const { Engine, Render, Runner, World, Bodies, Mouse, MouseConstraint } = Matter;

        engine = Engine.create();
        runner = Runner.create();

        // Detect elements to turn into physics bodies
        const selectors = [
            'header h1', 'header p',
            'nav .nav-container a',
            '.profile-img',
            'section h2',
            'section p',
            '.skill-item',
            '.contact-btn',
            'footer p'
        ];

        const elements = [];
        selectors.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => elements.push(el));
        });

        elements.forEach((el, index) => {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;

            // Save original style to restore later if needed
            el.dataset.origStyle = el.getAttribute('style') || '';
            el.dataset.origPos = JSON.stringify({
                top: el.offsetTop,
                left: el.offsetLeft,
                width: rect.width,
                height: rect.height
            });

            const body = Bodies.rectangle(
                rect.left + rect.width / 2,
                rect.top + rect.height / 2,
                rect.width,
                rect.height,
                {
                    restitution: 0.7,      // زيادة الارتداد قليلاً
                    friction: 0.01,        // تقليل الاحتكاك للحركة السلسة
                    frictionAir: 0.01,     // مقاومة الهواء المنخفضة
                    density: 0.004,        // كثافة خفيفة للحركة السريعة
                    chamfer: { radius: 10 }
                }
            );

            // Style the element for physics
            el.style.position = 'fixed';
            el.style.width = rect.width + 'px';
            el.style.height = rect.height + 'px';
            el.style.margin = '0';
            el.style.zIndex = '9999';
            el.style.pointerEvents = 'auto'; // Enable mouse interaction for dragging
            el.style.cursor = 'grab'; // إشارة للمستخدم بإمكانية السحب

            items.push({ body, el });
            World.add(engine.world, body);
        });

        // Add Boundaries
        const thickness = 100;
        walls = [
            Bodies.rectangle(window.innerWidth / 2, window.innerHeight + thickness / 2, window.innerWidth, thickness, { isStatic: true }), // Floor
            Bodies.rectangle(window.innerWidth / 2, -thickness / 2, window.innerWidth, thickness, { isStatic: true }), // Ceiling
            Bodies.rectangle(-thickness / 2, window.innerHeight / 2, thickness, window.innerHeight, { isStatic: true }), // Left
            Bodies.rectangle(window.innerWidth + thickness / 2, window.innerHeight / 2, thickness, window.innerHeight, { isStatic: true }) // Right
        ];
        World.add(engine.world, walls);

        // Mouse interaction - Enhanced for better control
        const mouse = Mouse.create(document.body);
        mouseConstraint = MouseConstraint.create(engine, {
            mouse: mouse,
            constraint: {
                stiffness: 0.8,  // زيادة الصلابة لاستجابة أسرع
                render: { visible: false },
                damping: 0.1,     // إضافة تخميد للحركة الناعمة
                angularStiffness: 0  // منع الدوران المفاجئ عند السحب
            }
        });
        World.add(engine.world, mouseConstraint);

        // Keep mouse in sync with scroll
        mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
        mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);

        // إضافة مؤثرات بصرية عند التحكم بالماوس
        Matter.Events.on(mouseConstraint, 'mousedown', function (event) {
            const body = mouseConstraint.body;
            if (body) {
                const item = items.find(i => i.body === body);
                if (item && item.el) {
                    // إضافة تأثير عند الإمساك بالعنصر
                    item.el.style.transition = 'box-shadow 0.2s ease, transform 0.2s ease';
                    item.el.style.boxShadow = '0 0 40px rgba(99, 102, 241, 0.8), 0 0 80px rgba(168, 85, 247, 0.4)';
                    item.el.style.cursor = 'grabbing';
                    item.el.style.zIndex = '10000';
                }
            }
        });

        Matter.Events.on(mouseConstraint, 'mouseup', function (event) {
            items.forEach(item => {
                if (item.el) {
                    // إزالة التأثير عند إفلات العنصر
                    item.el.style.boxShadow = '';
                    item.el.style.cursor = 'grab';
                    item.el.style.zIndex = '9999';
                }
            });
        });

        // تحديث مؤشر الماوس عند التحويم على العناصر
        Matter.Events.on(mouseConstraint, 'mousemove', function (event) {
            const hoveredBody = Matter.Query.point(items.map(i => i.body), mouse.position)[0];
            if (hoveredBody) {
                document.body.style.cursor = 'grab';
            } else if (!mouseConstraint.body) {
                document.body.style.cursor = 'default';
            }
        });

        // Animation Loop
        (function update() {
            if (mode !== 'normal') {
                items.forEach(({ body, el }) => {
                    const { x, y } = body.position;
                    const angle = body.angle;
                    el.style.left = (x - el.offsetWidth / 2) + 'px';
                    el.style.top = (y - el.offsetHeight / 2) + 'px';
                    el.style.transform = `rotate(${angle}rad)`;
                });

                if (mode === 'antigravity') {
                    items.forEach(({ body }) => {
                        // Apply a small upward force to simulate anti-gravity
                        Matter.Body.applyForce(body, body.position, { x: 0, y: -0.005 * body.mass });
                    });
                }
            }

            if (mode !== 'normal') {
                Engine.update(engine);
                requestAnimationFrame(update);
            }
        })();
    }

    function toggleGravity() {
        if (mode === 'normal') {
            mode = 'gravity';
            toggleBtn.innerHTML = 'تفعيل انعدام الجاذبية 🎈';
            toggleBtn.style.background = 'var(--secondary)';
            if (!engine) initPhysics();
            Runner.run(runner, engine);
            document.body.style.overflow = 'hidden';
        } else if (mode === 'gravity') {
            mode = 'antigravity';
            toggleBtn.innerHTML = 'إعادة الوضع الطبيعي 🔄';
            toggleBtn.style.background = 'var(--accent)';
            engine.world.gravity.y = 0; // Turn off global gravity
        } else {
            // Restore everything
            location.reload(); // Simplest way to "clean up" physics transformations
        }
    }

    toggleBtn.addEventListener('click', toggleGravity);

    // Handle window resize
    window.addEventListener('resize', () => {
        if (mode !== 'normal') {
            // Reposition walls
            const thickness = 100;
            Matter.Body.setPosition(walls[0], { x: window.innerWidth / 2, y: window.innerHeight + thickness / 2 });
            Matter.Body.setPosition(walls[1], { x: window.innerWidth / 2, y: -thickness / 2 });
            Matter.Body.setPosition(walls[2], { x: -thickness / 2, y: window.innerHeight / 2 });
            Matter.Body.setPosition(walls[3], { x: window.innerWidth + thickness / 2, y: window.innerHeight / 2 });
        }
    });

})();
