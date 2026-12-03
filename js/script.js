const app = document.querySelector('#app');
const notice = document.querySelector('#notice');
const topNote = document.querySelector('#top-note');
const initialParams = new URLSearchParams(window.location.search);

let contacts = [];
let currentView = initialParams.get('view') === 'contacts' ? 'contacts' : 'form';
let editingId = initialParams.get('edit');
let searchQuery = initialParams.get('q') ?? '';

if (editingId) {
    currentView = 'form';
}

async function apiRequest(method, data) {
    const response = await fetch('api.php', {
        method,
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
        },
        body: data ? JSON.stringify(data) : undefined,
    });
    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error('The server returned an invalid response. Make sure Apache and PHP are running.');
    }

    if (!response.ok) {
        throw new Error(result.error || `The request failed (${response.status}).`);
    }

    return result;
}

async function loadContacts() {
    const result = await apiRequest('GET');
    if (!Array.isArray(result.contacts)) {
        throw new Error('The server returned an invalid contacts list.');
    }

    return result.contacts.map((contact) => ({ ...contact, id: String(contact.id) }));
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[character]);
}

function showNotice(message, type = 'success') {
    notice.textContent = message;
    notice.className = `alert ${type === 'error' ? 'error-alert' : 'success-alert'}`;
    notice.hidden = false;
}

function hideNotice() {
    notice.textContent = '';
    notice.hidden = true;
}

function syncUrl() {
    const url = new URL(window.location.href);
    url.search = '';

    if (editingId) {
        url.searchParams.set('edit', editingId);
    } else if (currentView === 'contacts') {
        url.searchParams.set('view', 'contacts');
        if (searchQuery) {
            url.searchParams.set('q', searchQuery);
        }
    }

    window.history.replaceState(null, '', url);
}

function renderForm() {
    const contact = editingId ? contacts.find((item) => item.id === editingId) : null;
    if (editingId && !contact) {
        editingId = null;
        currentView = 'contacts';
        syncUrl();
        showNotice('That contact could not be found.', 'error');
        render();
        return;
    }

    const value = (field) => escapeHtml(contact?.[field] ?? '');
    app.innerHTML = `
        <div class="form-layout">
            <section class="panel form-panel">
                <h2>${contact ? 'Edit contact' : 'Add a contact'}</h2>
                <p class="form-sub">${contact ? 'Update the details below.' : 'Save someone new to your directory.'}</p>
                <form id="contact-form">
                    <input type="hidden" name="id" value="${value('id')}">
                    <label for="name">Name *</label>
                    <input id="name" name="name" maxlength="120" required value="${value('name')}" placeholder="e.g. Alex Morgan">
                    <label for="email">Email *</label>
                    <input id="email" name="email" type="email" maxlength="190" required value="${value('email')}" placeholder="alex@example.com">
                    <label for="company">Company</label>
                    <input id="company" name="company" maxlength="120" value="${value('company')}" placeholder="Where they work">
                    <label for="phone">Phone</label>
                    <input id="phone" name="phone" type="tel" maxlength="40" value="${value('phone')}" placeholder="+1 555 0100">
                    <label for="notes">Notes</label>
                    <textarea id="notes" name="notes" maxlength="10000" placeholder="Anything worth remembering…">${value('notes')}</textarea>
                    <div class="form-actions">
                        <button class="btn primary" type="submit">${contact ? 'Save changes' : 'Add contact'}</button>
                        ${contact ? '<button class="btn muted" type="button" data-action="cancel">Cancel</button>' : ''}
                    </div>
                </form>
            </section>
        </div>`;
}

function renderDirectory() {
    const filteredContacts = contacts.filter((contact) => {
        const searchable = `${contact.name} ${contact.email} ${contact.company}`.toLowerCase();
        return searchable.includes(searchQuery.toLowerCase());
    });

    const rows = filteredContacts.map((contact) => {
        const initials = Array.from(contact.name)[0]?.toLocaleUpperCase() ?? '?';
        return `
            <tr>
                <td><div class="person"><div class="avatar">${escapeHtml(initials)}</div><div><strong>${escapeHtml(contact.name)}</strong><small>${escapeHtml(contact.email)}</small></div></div></td>
                <td class="company">${escapeHtml(contact.company || '—')}</td>
                <td>${escapeHtml(contact.phone || '—')}</td>
                <td><div class="actions">
                    <button class="btn soft icon-btn" type="button" data-action="edit" data-id="${escapeHtml(contact.id)}">Edit</button>
                    <button class="btn danger icon-btn" type="button" data-action="delete" data-id="${escapeHtml(contact.id)}">Delete</button>
                </div></td>
            </tr>`;
    }).join('');

    app.innerHTML = `
        <section class="intro">
            <div class="eyebrow">Your contact desk</div>
            <h1>Hi Administrator!</h1>
            <p>Manage your saved contacts and keep the important details close.</p>
        </section>
        <div class="stats">
            <div class="stat"><strong>${contacts.length}</strong><span>saved contacts</span></div>
            <div class="stat"><strong>${filteredContacts.length}</strong><span>${searchQuery ? 'search results' : 'shown in directory'}</span></div>
        </div>
        <div class="directory-layout">
            <section class="panel">
                <div class="panel-head">
                    <div>
                        <h2>Contact directory</h2>
                        <div class="count">${searchQuery ? `Matching “${escapeHtml(searchQuery)}”` : 'Your people and their details'}</div>
                    </div>
                    <div class="directory-tools">
                        <form class="search" id="search-form">
                            <input type="search" name="q" value="${escapeHtml(searchQuery)}" placeholder="Search contacts…" aria-label="Search contacts">
                            <button class="btn muted" type="submit">Search</button>
                            ${searchQuery ? '<button class="btn muted" type="button" data-action="clear-search">Clear</button>' : ''}
                        </form>
                        <button class="btn primary" type="button" data-action="add">Add contact</button>
                    </div>
                </div>
                ${filteredContacts.length === 0
                    ? `<div class="empty"><b>${searchQuery ? 'No matching contacts' : 'Your directory is ready'}</b>${searchQuery ? 'Try another name, email, or company.' : 'Add your first contact using the button above.'}</div>`
                    : `<div class="table-wrap">
                        <table>
                            <thead><tr><th>Person</th><th>Company</th><th>Phone</th><th>Actions</th></tr></thead>
                            <tbody>${rows}</tbody>
                        </table>
                    </div>`}
            </section>
        </div>`;
}

function render() {
    topNote.hidden = currentView !== 'contacts';
    if (currentView === 'contacts') {
        renderDirectory();
    } else {
        renderForm();
    }
}

async function saveContact(form) {
    if (!form.reportValidity()) {
        return;
    }

    const values = new FormData(form);
    const id = String(values.get('id') || '');
    const contact = {
        ...(id ? { id } : {}),
        name: String(values.get('name') || '').trim(),
        email: String(values.get('email') || '').trim(),
        company: String(values.get('company') || '').trim(),
        phone: String(values.get('phone') || '').trim(),
        notes: String(values.get('notes') || '').trim(),
    };

    if (!contact.name || contact.name.length > 120 || contact.email.length > 190 ||
        contact.company.length > 120 || contact.phone.length > 40 || contact.notes.length > 10000) {
        showNotice('Please check the contact details and character limits.', 'error');
        return;
    }

    const isEditing = Boolean(id);
    if (isEditing && !contacts.some((item) => item.id === id)) {
        showNotice('That contact could not be found.', 'error');
        return;
    }

    try {
        await apiRequest(isEditing ? 'PUT' : 'POST', contact);
        contacts = await loadContacts();
    } catch (error) {
        showNotice(`Could not save contact: ${error.message}`, 'error');
        return;
    }

    editingId = null;
    searchQuery = '';
    currentView = 'contacts';
    syncUrl();
    render();
    showNotice(isEditing ? 'Contact updated.' : 'Contact added to your directory.');
}

app.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!(event.target instanceof HTMLFormElement)) {
        return;
    }

    if (event.target.matches('#contact-form')) {
        await saveContact(event.target);
    } else if (event.target.matches('#search-form')) {
        searchQuery = String(new FormData(event.target).get('q') || '').trim();
        syncUrl();
        renderDirectory();
    }
});

app.addEventListener('click', async (event) => {
    if (!(event.target instanceof Element)) {
        return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) {
        return;
    }

    const { action, id } = button.dataset;
    if (action === 'add') {
        editingId = null;
        currentView = 'form';
        searchQuery = '';
        syncUrl();
        hideNotice();
        render();
    } else if (action === 'cancel') {
        editingId = null;
        currentView = 'contacts';
        syncUrl();
        render();
    } else if (action === 'clear-search') {
        searchQuery = '';
        syncUrl();
        renderDirectory();
    } else if (action === 'edit') {
        editingId = id;
        currentView = 'form';
        syncUrl();
        hideNotice();
        render();
    } else if (action === 'delete') {
        if (!window.confirm('Delete this contact? This cannot be undone.')) {
            return;
        }

        try {
            await apiRequest('DELETE', { id });
            contacts = await loadContacts();
        } catch (error) {
            showNotice(`Could not delete contact: ${error.message}`, 'error');
            return;
        }

        renderDirectory();
        showNotice('Contact deleted.');
    }
});

async function initialize() {
    try {
        contacts = await loadContacts();
    } catch (error) {
        if (editingId) {
            editingId = null;
            currentView = 'contacts';
            syncUrl();
        }
        showNotice(`Could not load contacts: ${error.message}`, 'error');
    }

    render();
}

initialize();
