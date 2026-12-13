const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzWZ-C1Grp7hKnsbX87X8WKXSbXqFQmngdgbLERovyKLx1ych5icpSRxIixeTYRnTZY/exec";

/* ==========================================================================
   Medición interna (sin datos personales)
   Publica eventos en window.dataLayer para que puedan conectarse a futuro
   (por ejemplo, con Google Tag Manager). NO envía nada a Meta ni a otras
   plataformas: los eventos existentes de Meta Pixel se conservan sin cambios.
   ========================================================================== */
window.dataLayer = window.dataLayer || [];
window.fixyTrack = function (event, params) {
    try {
        window.dataLayer.push(Object.assign({ event: event }, params || {}));
    } catch (e) { /* sin efecto */ }
};

const DEPOSITO = {
    direccion: 'Fernández 1957, Parque Avellaneda, CABA. CP 1407.',
    direccionCorta: 'Fernández 1957, Parque Avellaneda, CABA',
    lat: -34.6543345,
    lng: -58.4662533
};

document.addEventListener('DOMContentLoaded', () => {
    const track = window.fixyTrack;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --- Menú mobile ---
    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');

    function setMenu(open) {
        menu.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
        btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        btn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    }

    btn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); btn.focus(); }
    });

    // --- Header al hacer scroll ---
    const navbar = document.getElementById('navbar');
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // --- Sección actual en la navegación ---
    const navLinks = Array.from(menu.querySelectorAll('a[href^="#"]'));
    if ('IntersectionObserver' in window) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                navLinks.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + entry.target.id));
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        navLinks.forEach(a => {
            const target = document.querySelector(a.getAttribute('href'));
            if (target) sectionObserver.observe(target);
        });
    }

    // --- CTAs de asistencia: conservan el evento existente de Meta Pixel ---
    document.querySelectorAll('[data-cta]').forEach(cta => {
        cta.addEventListener('click', () => {
            if (typeof fbq !== 'undefined') {
                fbq('trackCustom', 'ClickFormularioTransportistas');
            }
            track('cta_asistencia_click', { ubicacion: cta.getAttribute('data-cta') });
        });
    });

    // --- Aparición suave ---
    const revealables = document.querySelectorAll('[data-reveal]');
    if ('IntersectionObserver' in window && !prefersReducedMotion) {
        const revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        revealables.forEach(el => revealObserver.observe(el));
    } else {
        revealables.forEach(el => el.classList.add('is-revealed'));
    }

    // --- CTA fijo en mobile ---
    const sticky = document.querySelector('[data-sticky-cta]');
    const stickyLink = sticky ? sticky.querySelector('a') : null;
    const hero = document.getElementById('inicio');
    const registro = document.getElementById('registro');
    if (sticky && 'IntersectionObserver' in window) {
        const state = { hero: true, registro: false };
        const update = () => {
            const visible = !state.hero && !state.registro;
            sticky.classList.toggle('is-visible', visible);
            sticky.setAttribute('aria-hidden', String(!visible));
            if (stickyLink) stickyLink.tabIndex = visible ? 0 : -1;
            document.body.classList.toggle('has-sticky', visible && window.innerWidth < 960);
        };
        new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.target === hero) state.hero = entry.isIntersecting;
                if (entry.target === registro) state.registro = entry.isIntersecting;
            });
            update();
        }, { threshold: 0.05 }).observe(hero);
        new IntersectionObserver((entries) => {
            entries.forEach(entry => { state.registro = entry.isIntersecting; });
            update();
        }, { threshold: 0 }).observe(registro);
        window.addEventListener('resize', update);
    }

    // --- Copiar dirección ---
    document.querySelectorAll('[data-copiar-direccion]').forEach(button => {
        button.addEventListener('click', async () => {
            const label = button.querySelector('span');
            const original = label.textContent;
            let ok = false;
            try {
                await navigator.clipboard.writeText(DEPOSITO.direccion);
                ok = true;
            } catch (e) {
                const area = document.createElement('textarea');
                area.value = DEPOSITO.direccion;
                area.setAttribute('readonly', '');
                area.style.position = 'absolute';
                area.style.left = '-9999px';
                document.body.appendChild(area);
                area.select();
                try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
                area.remove();
            }
            label.textContent = ok ? '¡Dirección copiada!' : DEPOSITO.direccion;
            setTimeout(() => { label.textContent = original; }, 2400);
            track('copiar_direccion_click', { ubicacion: button.getAttribute('data-copiar-direccion') });
        });
    });

    // --- Cómo llegar ---
    document.querySelectorAll('[data-como-llegar]').forEach(link => {
        link.addEventListener('click', () => track('como_llegar_click', { ubicacion: link.getAttribute('data-como-llegar') }));
    });

    // --- Año en el footer ---
    document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

    // --- Rango de tarifas desde el archivo central (data/tarifas.js) ---
    const tarifas = window.FIXY_TARIFAS;
    if (tarifas && tarifas.rango_destacado) {
        const fmt = new Intl.NumberFormat('es-AR');
        document.querySelectorAll('[data-rango="desde"]').forEach(el => { el.textContent = '$' + fmt.format(tarifas.rango_destacado.desde); });
        document.querySelectorAll('[data-rango="hasta"]').forEach(el => { el.textContent = '$' + fmt.format(tarifas.rango_destacado.hasta); });
    }

    // --- Attendance Form Logic ---
    const attendanceForm = document.getElementById('registroForm');
    const attendanceDate = document.getElementById('attendance-date');
    const attendanceDateError = document.getElementById('attendance-date-error');
    const whatsappPhone = document.getElementById('whatsapp-phone');
    const whatsappPhoneError = document.getElementById('whatsapp-phone-error');
    const formMessage = document.getElementById('formMessage');
    const whatsappFallback = document.getElementById('whatsappFallback');
    const whatsappConfirmationUrl = 'https://wa.link/z41rr9';

    function getTodayValue() {
        const today = new Date();
        const timezoneOffset = today.getTimezoneOffset() * 60000;
        return new Date(today.getTime() - timezoneOffset).toISOString().split('T')[0];
    }

    function showDateError(message) {
        attendanceDateError.textContent = message;
        attendanceDate.setAttribute('aria-invalid', 'true');
    }

    function clearDateError() {
        attendanceDateError.textContent = '';
        attendanceDate.removeAttribute('aria-invalid');
    }

    function cleanPhoneValue(value) {
        return value.replace(/\D/g, '');
    }

    function showPhoneError() {
        whatsappPhoneError.textContent = 'Ingresá un número de WhatsApp válido.';
        whatsappPhone.setAttribute('aria-invalid', 'true');
    }

    function clearPhoneError() {
        whatsappPhoneError.textContent = '';
        whatsappPhone.removeAttribute('aria-invalid');
    }

    function getValidPhoneValue() {
        const cleanPhone = cleanPhoneValue(whatsappPhone.value);

        if (cleanPhone.length < 10 || cleanPhone.length > 13) {
            showPhoneError();
            whatsappPhone.focus();
            return '';
        }

        clearPhoneError();
        return cleanPhone;
    }

    // --- Opciones de día (mismo campo dia_asistencia, mismo formato AAAA-MM-DD) ---
    const attendanceTime = document.getElementById('attendance-time');

    function toDateValue(date) {
        const offset = date.getTimezoneOffset() * 60000;
        return new Date(date.getTime() - offset).toISOString().split('T')[0];
    }

    function renderDayOptions() {
        const keep = attendanceDate.value;
        attendanceDate.querySelectorAll('option[value]:not([value=""])').forEach(o => o.remove());
        const now = new Date();
        const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        // Si ya pasó la última charla del día (17:00 + tolerancia), se empieza por el día siguiente.
        if (now.getHours() * 60 + now.getMinutes() > 17 * 60 + 5) cursor.setDate(cursor.getDate() + 1);
        const todayValue = getTodayValue();
        const tomorrowValue = toDateValue(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
        let count = 0;
        while (count < 10) {
            const day = cursor.getDay();
            if (day !== 0 && day !== 6) {
                const value = toDateValue(cursor);
                let label = cursor.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
                label = label.charAt(0).toUpperCase() + label.slice(1);
                if (value === todayValue) label = 'Hoy, ' + label.toLowerCase();
                else if (value === tomorrowValue) label = 'Mañana, ' + label.toLowerCase();
                const opt = document.createElement('option');
                opt.value = value;
                opt.textContent = label;
                attendanceDate.appendChild(opt);
                count++;
            }
            cursor.setDate(cursor.getDate() + 1);
        }
        attendanceDate.value = keep;
    }

    // --- Preselección de horario desde la sección de charlas ---
    function selectTime(value) {
        if (!attendanceTime) return;
        attendanceTime.value = value;
        attendanceTime.dispatchEvent(new Event('change', { bubbles: true }));
    }

    document.querySelectorAll('[data-horario]').forEach(link => {
        link.addEventListener('click', () => selectTime(link.getAttribute('data-horario')));
    });

    // --- Confirmación posterior al envío ---
    const confirmacion = document.getElementById('confirmacion');

    function formatLongDate(value) {
        const [y, m, d] = value.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        const text = date.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    function buildCalendarLinks(dateValue, timeValue) {
        const [y, m, d] = dateValue.split('-');
        const [hh, mm] = timeValue.split(':');
        const endH = String(Number(hh) + 1).padStart(2, '0');
        const start = `${y}${m}${d}T${hh}${mm}00`;
        const end = `${y}${m}${d}T${endH}${mm}00`;
        const title = 'Charla informativa para transportistas - Fixy';
        const details = 'Charla informativa de Fixy Logística. No necesitás turno previo ni confirmación. Tolerancia: 5 minutos.';
        const google = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
            + '&text=' + encodeURIComponent(title)
            + '&dates=' + start + '/' + end
            + '&ctz=America/Argentina/Buenos_Aires'
            + '&location=' + encodeURIComponent(DEPOSITO.direccion)
            + '&details=' + encodeURIComponent(details);
        const ics = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fixy Logistica//Charlas//ES', 'CALSCALE:GREGORIAN',
            'BEGIN:VEVENT',
            'UID:' + start + '-charla@fixy',
            'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
            'DTSTART;TZID=America/Argentina/Buenos_Aires:' + start,
            'DTEND;TZID=America/Argentina/Buenos_Aires:' + end,
            'SUMMARY:' + title,
            'LOCATION:' + DEPOSITO.direccion.replace(/,/g, '\\,'),
            'DESCRIPTION:' + details.replace(/,/g, '\\,'),
            'GEO:' + DEPOSITO.lat + ';' + DEPOSITO.lng,
            'END:VEVENT', 'END:VCALENDAR'
        ].join('\r\n');
        return { google, ics };
    }

    function showConfirmation(info) {
        if (!confirmacion) return;
        const firstName = (info.nombre || '').trim().split(/\s+/)[0];
        confirmacion.querySelector('[data-conf-saludo]').textContent = firstName
            ? `${firstName}, ya registramos tu asistencia.`
            : 'Ya registramos tu asistencia.';
        confirmacion.querySelector('[data-conf-fecha]').textContent = formatLongDate(info.fecha);
        confirmacion.querySelector('[data-conf-hora]').textContent = info.hora + ' h';

        const links = buildCalendarLinks(info.fecha, info.hora);
        const google = confirmacion.querySelector('[data-cal="google"]');
        const icsLink = confirmacion.querySelector('[data-cal="ics"]');
        google.href = links.google;
        icsLink.href = URL.createObjectURL(new Blob([links.ics], { type: 'text/calendar;charset=utf-8' }));
        icsLink.setAttribute('download', 'charla-fixy.ics');

        attendanceForm.hidden = true;
        confirmacion.hidden = false;
        confirmacion.focus({ preventScroll: true });
        confirmacion.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }

    if (confirmacion) {
        const calToggle = confirmacion.querySelector('[data-cal-toggle]');
        const calOptions = document.getElementById('cal-opciones');
        calToggle.addEventListener('click', () => {
            const open = calOptions.hidden;
            calOptions.hidden = !open;
            calToggle.setAttribute('aria-expanded', String(open));
        });
        calOptions.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
            track('agregar_calendario_click', { tipo: a.getAttribute('data-cal') });
            calOptions.hidden = true;
            calToggle.setAttribute('aria-expanded', 'false');
        }));
        confirmacion.querySelector('[data-conf-volver]').addEventListener('click', () => {
            confirmacion.hidden = true;
            attendanceForm.hidden = false;
            formMessage.textContent = '';
            if (whatsappFallback) whatsappFallback.classList.add('hidden');
            renderDayOptions();
            attendanceForm.querySelector('input, select').focus();
        });
    }

    if (attendanceForm && attendanceDate) {
        attendanceDate.min = getTodayValue();
        renderDayOptions();

        if (whatsappPhone) {
            whatsappPhone.addEventListener('input', clearPhoneError);
        }

        // Inicio del formulario (una sola vez por visita)
        let formStarted = false;
        attendanceForm.addEventListener('focusin', () => {
            if (formStarted) return;
            formStarted = true;
            track('formulario_inicio');
        });

        if (attendanceTime) {
            attendanceTime.addEventListener('change', () => {
                if (attendanceTime.value) track('horario_seleccion', { horario: attendanceTime.value });
            });
        }

        attendanceDate.addEventListener('change', () => {
            clearDateError();

            if (!attendanceDate.value) {
                return;
            }

            const selectedDate = new Date(`${attendanceDate.value}T00:00:00`);
            const selectedDay = selectedDate.getDay();

            if (attendanceDate.value < getTodayValue()) {
                showDateError('No se pueden seleccionar fechas anteriores al día actual.');
                attendanceDate.value = '';
                return;
            }

            if (selectedDay === 0 || selectedDay === 6) {
                showDateError('Las charlas se realizan únicamente de lunes a viernes.');
                attendanceDate.value = '';
            }
        });

        attendanceForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            clearDateError();
            clearPhoneError();
            formMessage.textContent = '';
            formMessage.classList.remove('form-message-error');
            if (whatsappFallback) {
                whatsappFallback.classList.add('hidden');
            }

            if (!attendanceForm.checkValidity()) {
                attendanceForm.reportValidity();
                return;
            }

            if (attendanceDate.value < getTodayValue()) {
                showDateError('No se pueden seleccionar fechas anteriores al día actual.');
                attendanceDate.value = '';
                attendanceDate.focus();
                return;
            }

            const selectedDate = new Date(`${attendanceDate.value}T00:00:00`);
            const selectedDay = selectedDate.getDay();

            if (selectedDay === 0 || selectedDay === 6) {
                showDateError('Las charlas se realizan únicamente de lunes a viernes.');
                attendanceDate.value = '';
                attendanceDate.focus();
                return;
            }

            const cleanWhatsapp = getValidPhoneValue();

            if (!cleanWhatsapp) {
                return;
            }

            const submitButton = attendanceForm.querySelector('button[type="submit"]');
            const originalButtonText = submitButton.textContent;
            const formData = new FormData(attendanceForm);
            const data = {
                nombre_apellido: formData.get('nombre_apellido'),
                whatsapp: cleanWhatsapp,
                dia_asistencia: formData.get('dia_asistencia'),
                horario_asistencia: formData.get('horario_asistencia'),
                zona: formData.get('zona'),
                tipo_vehiculo: formData.get('tipo_vehiculo'),
                fecha_registro: new Date().toLocaleString("es-AR")
            };

            // Datos para la pantalla de confirmación (se guardan antes del reset; no se envían a ningún lado)
            const confirmationInfo = {
                nombre: data.nombre_apellido,
                fecha: data.dia_asistencia,
                hora: data.horario_asistencia
            };

            submitButton.disabled = true;
            submitButton.textContent = 'Enviando...';

            try {
                await fetch(GOOGLE_SCRIPT_URL, {
                    method: "POST",
                    mode: "no-cors",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(data)
                });

                if (typeof fbq !== "undefined") {
                    fbq("track", "Lead");
                }

                formMessage.textContent = 'Formulario enviado correctamente. Ahora te llevamos a WhatsApp para confirmar tu registro.';
                attendanceForm.reset();
                attendanceDate.min = getTodayValue();

                const whatsappWindow = window.open(whatsappConfirmationUrl, '_blank', 'noopener');
                if (!whatsappWindow && whatsappFallback) {
                    whatsappFallback.classList.remove('hidden');
                }

                track('registro_exitoso', { horario: confirmationInfo.hora });
                showConfirmation(confirmationInfo);
            } catch (error) {
                formMessage.textContent = 'No pudimos enviar el registro. Intentá nuevamente más tarde.';
                formMessage.classList.add('form-message-error');
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText;
            }
        });
    }
});
