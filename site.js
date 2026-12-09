(function () {
    'use strict';

    // Replace this with the public site key from a Google reCAPTCHA v3 key pair.
    var RECAPTCHA_SITE_KEY = '6LcsWPgtAAAAAMAsJU6TagXVxTljMJ1X8HMoYUI8';
    var RECAPTCHA_ACTION = 'demo_request';
    var recaptchaLoadPromise;
    var byId = function (id) {
        return document.getElementById(id);
    };
    var serverFieldIds = {
        name: 'f-name',
        company: 'f-co',
        email: 'f-email',
        phone: 'f-tel',
        job: 'f-job',
        sites: 'f-br'
    };
    var siteButtons = document.querySelectorAll('#lt-sz button, .pick button');

    function selectSiteCount(value) {
        siteButtons.forEach(function (button) {
            button.classList.toggle('on', button.textContent === value);
        });
        byId('f-br').value = value;
    }

    siteButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            selectSiteCount(button.textContent);
            byId('lt-card').scrollIntoView({block: 'center'});
            byId('f-name').focus();
        });
    });

    byId('f-br').addEventListener('change', function () {
        selectSiteCount(this.value);
    });

    function markInvalid(id, invalid, message) {
        var field = byId(id);
        var fieldContainer = field.parentNode;
        var errorMessage = fieldContainer.querySelector('.fe');

        fieldContainer.classList.toggle('bad', invalid);
        field.setAttribute('aria-invalid', invalid ? 'true' : 'false');

        if (errorMessage) {
            errorMessage.id = id + '-error';
            if (invalid && message) {
                errorMessage.textContent = message;
            }
            if (invalid) {
                field.setAttribute('aria-describedby', errorMessage.id);
            } else {
                field.removeAttribute('aria-describedby');
            }
        }

        return invalid;
    }

    function focusFirstInvalidField() {
        var firstInvalid = document.querySelector('#lt-card .fld.bad input, #lt-card .fld.bad select, #lt-card .consent.bad input');

        if (firstInvalid) {
            firstInvalid.focus();
        }
    }

    function applyServerErrors(errors) {
        Object.keys(errors || {}).forEach(function (fieldName) {
            var fieldId = serverFieldIds[fieldName];

            if (fieldId) {
                markInvalid(fieldId, true, errors[fieldName]);
            }
        });

        if (errors && errors.consent) {
            byId('f-ok').parentNode.classList.add('bad');
            byId('f-ok').setAttribute('aria-invalid', 'true');
        }

        focusFirstInvalidField();
    }

    // Load reCAPTCHA early for useful behavioural context, then create a fresh
    // single-use token only when a validated form is ready to be submitted.
    function loadRecaptcha() {
        if (recaptchaLoadPromise) {
            return recaptchaLoadPromise;
        }

        recaptchaLoadPromise = new Promise(function (resolve, reject) {
            if (!RECAPTCHA_SITE_KEY || RECAPTCHA_SITE_KEY.indexOf('replace-with-') === 0) {
                reject(new Error('recaptcha_not_configured'));
                return;
            }

            if (window.grecaptcha) {
                window.grecaptcha.ready(resolve);
                return;
            }

            var script = document.createElement('script');
            var loadTimeout = window.setTimeout(function () {
                reject(new Error('recaptcha_load_failed'));
            }, 10000);

            script.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(RECAPTCHA_SITE_KEY);
            script.async = true;
            script.defer = true;
            script.addEventListener('load', function () {
                window.clearTimeout(loadTimeout);
                if (!window.grecaptcha) {
                    reject(new Error('recaptcha_load_failed'));
                    return;
                }
                window.grecaptcha.ready(resolve);
            }, {once: true});
            script.addEventListener('error', function () {
                window.clearTimeout(loadTimeout);
                reject(new Error('recaptcha_load_failed'));
            }, {once: true});
            document.head.appendChild(script);
        });

        return recaptchaLoadPromise;
    }

    function createRecaptchaToken() {
        return loadRecaptcha().then(function () {
            return window.grecaptcha.execute(RECAPTCHA_SITE_KEY, {action: RECAPTCHA_ACTION});
        });
    }

    function setButtonLoading(button, loading) {
        button.disabled = loading;
        button.classList.toggle('is-loading', loading);
        button.textContent = loading ? 'Sending…' : 'Request a demo';
    }

    function showError(message, button) {
        var status = byId('lt-msg');
        status.style.display = 'block';
        status.style.color = '#d92d20';
        status.textContent = message;
        setButtonLoading(button, false);
    }

    function showSuccess(data) {
        var card = byId('lt-card');

        card.classList.add('is-success');
        card.innerHTML = '<div class="demo-success" role="status" aria-live="polite" tabindex="-1">'
            + '<div class="demo-success-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4.5 4.5L19 7"/></svg></div>'
            + '<p class="demo-success-eyebrow">Request received</p>'
            + '<h3>Thank You</h3>'
            + '<p class="demo-success-copy">Your demo request is safely with our team. We’ll be in touch shortly to arrange a time that works for you.</p>'
            + '<div class="demo-success-next"><span class="demo-success-next-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3 7l9 6 9-6"/></svg></span><div><strong>What happens next?</strong><p>We’ll review your requirements and contact you at <span class="demo-success-email"></span>.</p></div></div>'
            + '<p class="demo-success-contact">Need to speak sooner? <a href="tel:+441254664064">Call 01254 664 064</a></p>'
            + '</div>';

        card.querySelector('.demo-success-email').textContent = data.email;
        card.querySelector('.demo-success').focus();
    }

    byId('lt-go').addEventListener('click', function () {
        var status = byId('lt-msg');
        var name = byId('f-name').value.trim();
        var company = byId('f-co').value.trim();
        var email = byId('f-email').value.trim();
        var phone = byId('f-tel').value.trim();
        var jobTitle = byId('f-job').value.trim();
        var errors = [
            markInvalid('f-name', name === '' || name.length > 100, 'Enter your name.'),
            markInvalid('f-co', company === '' || company.length > 120, 'Enter your company name.'),
            markInvalid('f-email', email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), 'Enter a valid business email address.'),
            markInvalid('f-tel', !/^[0-9+\s().-]{7,40}$/.test(phone), 'Enter a valid phone number.'),
            markInvalid('f-job', jobTitle === '' || jobTitle.length > 100, 'Enter your job title.'),
            markInvalid('f-br', !byId('f-br').value, 'Choose how many sites you operate.')
        ];

        byId('f-ok').parentNode.classList.remove('bad');
        byId('f-ok').setAttribute('aria-invalid', 'false');
        status.style.display = 'block';
        if (errors.indexOf(true) > -1) {
            status.style.color = '#d92d20';
            status.textContent = 'Please correct the highlighted fields.';
            focusFirstInvalidField();
            return;
        }

        if (!byId('f-ok').checked) {
            byId('f-ok').parentNode.classList.add('bad');
            byId('f-ok').setAttribute('aria-invalid', 'true');
            status.style.color = '#d92d20';
            status.textContent = 'Please tick the box to agree to the Privacy Policy.';
            byId('f-ok').focus();
            return;
        }

        var button = byId('lt-go');
        var data = {
            name: name,
            company: company,
            email: email,
            phone: phone,
            job: jobTitle,
            sites: byId('f-br').value,
            website: byId('f-hp').value,
            consent: byId('f-ok').checked
        };

        status.style.display = 'none';
        status.textContent = '';
        setButtonLoading(button, true);

        createRecaptchaToken()
            .then(function (token) {
                data.recaptcha_token = token;

                return fetch('submission.php', {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });
            })
            .then(function (response) {
                return response.json().catch(function () {
                    return {};
                }).then(function (body) {
                    return {ok: response.ok && body.ok === true, body: body};
                });
            })
            .then(function (result) {
                if (result.ok) {
                    showSuccess(data);
                    return;
                }

                if (result.body.errors) {
                    applyServerErrors(result.body.errors);
                }
                showError(result.body.message || 'We couldn’t send your request. Please try again later or call 01254 664 064.', button);
            })
            .catch(function () {
                showError('We couldn’t verify or send your request. Please refresh the page and try again.', button);
            });
    });

    if (RECAPTCHA_SITE_KEY && RECAPTCHA_SITE_KEY.indexOf('replace-with-') !== 0) {
        loadRecaptcha().catch(function () {});
    }
}());

(function () {
    'use strict';

    var button = document.querySelector('.menu-btn');
    var navigation = document.getElementById('site-nav');

    if (!button || !navigation) {
        return;
    }

    function setMenu(open) {
        navigation.classList.toggle('open', open);
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    button.addEventListener('click', function () {
        setMenu(!navigation.classList.contains('open'));
    });
    navigation.addEventListener('click', function (event) {
        if (event.target.closest('a')) {
            setMenu(false);
        }
    });
    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && navigation.classList.contains('open')) {
            setMenu(false);
            button.focus();
        }
    });
    window.addEventListener('resize', function () {
        if (window.innerWidth > 960) {
            setMenu(false);
        }
    });
}());

(function(){
var d=document.querySelector(".dd");if(!d)return;
var b=d.querySelector(".dd-b");
function set(o){d.classList.toggle("open",o);b.setAttribute("aria-expanded",o?"true":"false")}
b.addEventListener("click",function(e){e.stopPropagation();set(!d.classList.contains("open"))});
document.addEventListener("click",function(e){if(!d.contains(e.target))set(false)});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&d.classList.contains("open")){set(false);b.focus()}});
d.addEventListener("focusout",function(e){if(!d.contains(e.relatedTarget))set(false)});
})();
