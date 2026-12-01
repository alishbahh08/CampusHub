import { initializeApp } from 'firebase/app';

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    onSnapshot
} from 'firebase/firestore';

import { firebaseConfig } from './firebase-config.js';

const $ = id => document.getElementById(id);

const demo =
    firebaseConfig.apiKey === 'YOUR_API_KEY' ||
    firebaseConfig.projectId === 'YOUR_PROJECT_ID';

const db = demo
    ? null
    : getFirestore(initializeApp(firebaseConfig));

// SAMPLE RECORDS

const sample = {
    students: [
        {
            name: 'Ayesha Khan',
            email: 'ayesha@example.com',
            department: 'Computer Science',
            semester: 6,
            cgpa: 3.90
        },
        {
            name: 'Sara Ahmed',
            email: 'sara@example.com',
            department: 'Software Engineering',
            semester: 7,
            cgpa: 3.85
        },
        {
            name: 'Ali Hassan',
            email: 'ali@example.com',
            department: 'Computer Science',
            semester: 7,
            cgpa: 3.65
        },
        {
            name: 'Ahmed Raza',
            email: 'ahmed@example.com',
            department: 'Computer Science',
            semester: 4,
            cgpa: 2.70
        },
        {
            name: 'Usman Khan',
            email: 'usman@example.com',
            department: 'Software Engineering',
            semester: 5,
            cgpa: 2.70
        }
    ],

    courses: [
        {
            courseName: 'Advanced Database',
            courseCode: 'ADB',
            creditHours: 3,
            instructor: 'Instructor A',
            semester: 7
        },
        {
            courseName: 'Compiler Construction',
            courseCode: 'CC',
            creditHours: 3,
            instructor: 'Instructor B',
            semester: 7
        },
        {
            courseName: 'DevOps for Cloud Computing',
            courseCode: 'CSC418',
            creditHours: 3,
            instructor: 'Instructor C',
            semester: 7
        },
        {
            courseName: 'Data Science Fundamentals',
            courseCode: 'DS',
            creditHours: 3,
            instructor: 'Instructor D',
            semester: 7
        }
    ]
};

// FORM SCHEMAS

const schemas = {
    students: [
        ['name', 'Student name'],
        ['email', 'Email', 'email'],
        ['department', 'Department'],
        ['semester', 'Semester', 'number', 1, 8, 1],
        ['cgpa', 'CGPA', 'number', 0, 4, 0.01]
    ],

    courses: [
        ['courseName', 'Course name'],
        ['courseCode', 'Course code'],
        ['creditHours', 'Credit hours', 'number', 1, 6, 1],
        ['instructor', 'Instructor'],
        ['semester', 'Semester', 'number', 1, 8, 1]
    ]
};

const localKey = 'campushub-demo-v1';

let view = 'students';
let filter = 'all';
let editing = null;
let unsubscribe = null;
let busy = false;
let displayedRecords = [];

const getLocal = () =>
    JSON.parse(
        localStorage.getItem(localKey) ||
        '{"students":[],"courses":[]}'
    );

const putLocal = data =>
    localStorage.setItem(localKey, JSON.stringify(data));

const ref = name => collection(db, name);

// STATUS AND ERROR MESSAGES

function status(message, error = false) {
    $('status').textContent = message;
    $('status').classList.toggle('error', error);
}

function fail(e) {
    console.error('CampusHub operation failed:', e);

    status(e.message || String(e), true);

    const link = String(e.message || '').match(
        /https:\/\/console\.firebase\.google\.com\/[^\s]+/
    );

    if (link) {
        const a = document.createElement('a');

        a.href = link[0];
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = ' Open Firebase index creation page';

        $('status').append(a);
    }
}

async function run(fn) {
    if (busy) {
        status('Another database operation is running.', true);
        return;
    }

    busy = true;

    try {
        await fn();
    } catch (e) {
        fail(e);
    } finally {
        busy = false;
    }
}

// READ AND FILTER RECORDS

async function read(name, f = 'all') {

    if (demo) {
        let a = getLocal()[name];

        if (f === 'semester')
            a = a.filter(s => s.semester > 5);

        if (f === 'high')
            a = a.filter(s => s.cgpa >= 3.5);

        if (f === 'se')
            a = a.filter(
                s => s.department === 'Software Engineering'
            );

        if (f === 'low')
            a = a.filter(s => s.cgpa < 3);

        if (f === 'combined')
            a = a.filter(
                s => s.department === 'Computer Science'
                    && s.cgpa >= 3
            );

        if (['top', 'combined', 'sort'].includes(f))
            a = [...a].sort((a, b) => b.cgpa - a.cgpa);

        if (f === 'top')
            a = a.slice(0, 3);

        return a;
    }

    let constraints = [];

    switch (f) {

        case 'semester':
            constraints = [
                where('semester', '>', 5)
            ];
            break;

        case 'high':
            constraints = [
                where('cgpa', '>=', 3.5)
            ];
            break;

        case 'se':
            constraints = [
                where(
                    'department',
                    '==',
                    'Software Engineering'
                )
            ];
            break;

        case 'low':
            constraints = [
                where('cgpa', '<', 3)
            ];
            break;

        case 'sort':
            constraints = [
                orderBy('cgpa', 'desc')
            ];
            break;

        case 'top':
            constraints = [
                orderBy('cgpa', 'desc'),
                limit(3)
            ];
            break;

        case 'combined':
            constraints = [
                where(
                    'department',
                    '==',
                    'Computer Science'
                ),
                where('cgpa', '>=', 3),
                orderBy('cgpa', 'desc')
            ];
            break;
    }

    const snapshot = await getDocs(
        query(ref(name), ...constraints)
    );

    return snapshot.docs.map(d => ({
        ...d.data(),
        id: d.id
    }));
}

// CREATE RECORD

async function create(name, data) {

    if (demo) {
        const all = getLocal();
        const id = crypto.randomUUID();

        all[name].push({ ...data, id });

        putLocal(all);

        return id;
    }

    const documentRef = await addDoc(
        collection(db, name),
        data
    );

    console.log('Document created:', documentRef.id);

    return documentRef.id;
}

// UPDATE RECORD

async function update(name, id, data) {

    if (demo) {
        const all = getLocal();

        all[name] = all[name].map(r =>
            r.id === id ? { ...r, ...data } : r
        );

        putLocal(all);

    } else {

        await updateDoc(
            doc(db, name, id),
            data
        );
    }
}

// DELETE RECORD

async function remove(name, id) {

    if (demo) {
        const all = getLocal();

        all[name] = all[name].filter(r => r.id !== id);

        putLocal(all);

    } else {

        await deleteDoc(
            doc(db, name, id)
        );
    }
}

// GENERATE STUDENT AND COURSE FORMS

function form() {

    $('fields').replaceChildren();

    for (
        const [
            key,
            label,
            type = 'text',
            min,
            max,
            step
        ] of schemas[view]
    ) {

        const l = document.createElement('label');

        l.textContent = label;

        const i = document.createElement('input');

        i.name = key;
        i.type = type;
        i.required = true;
        i.placeholder = label;

        if (min !== undefined) {
            i.min = min;
            i.max = max;
            i.step = step;
        }

        if (editing) {
            i.value = editing[key] ?? '';
        }

        l.append(i);

        $('fields').append(l);
    }

    $('save').textContent = editing
        ? 'Save changes'
        : `+ Add ${view === 'students' ? 'student' : 'course'}`;

    $('cancel').hidden = !editing;
}

// QUERY BUTTONS

const filters = [
    ['all', 'All students'],
    ['semester', 'Semester > 5'],
    ['high', 'CGPA ≥ 3.5'],
    ['se', 'SE students'],
    ['low', 'CGPA < 3.0'],
    ['sort', 'CGPA ↓'],
    ['top', 'Top 3'],
    ['combined', 'High-performing CS']
];

function filterBar() {

    $('filters').replaceChildren();

    const options = view === 'students'
        ? filters
        : [['all', 'Show all courses']];

    for (const [key, label] of options) {

        const b = document.createElement('button');

        b.type = 'button';
        b.textContent = label;

        b.classList.toggle('active', filter === key);

        b.onclick = () => run(async () => {

            filter = key;

            filterBar();

            await refresh();

            status(`${label}: query completed.`);
        });

        $('filters').append(b);
    }
}

// DISPLAY DATABASE RECORDS

function render(records) {

    displayedRecords = records;

    const term = $('search').value.trim().toLowerCase();

    records = records.filter(r =>
        Object.values(r).some(v =>
            String(v).toLowerCase().includes(term)
        )
    );

    const keys = schemas[view];

    $('head').replaceChildren();

    const h = document.createElement('tr');

    for (
        const label of [
            'Document ID',
            ...keys.map(x => x[1]),
            'Actions'
        ]
    ) {

        const th = document.createElement('th');

        th.textContent = label;

        h.append(th);
    }

    $('head').append(h);

    $('rows').replaceChildren();

    for (const record of records) {

        const tr = document.createElement('tr');

        for (
            const key of [
                'id',
                ...keys.map(x => x[0])
            ]
        ) {

            const td = document.createElement('td');

            td.textContent =
                key === 'cgpa' &&
                    typeof record[key] === 'number'
                    ? record[key].toFixed(2)
                    : record[key] ?? '';

            tr.append(td);
        }

        const td = document.createElement('td');

        // EDIT BUTTON

        const e = document.createElement('button');

        e.type = 'button';
        e.className = 'secondary';
        e.textContent = 'Edit';

        e.onclick = () => {

            editing = record;

            form();

            $('recordForm').scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        };

        // DELETE BUTTON

        const d = document.createElement('button');

        d.type = 'button';
        d.className = 'danger';
        d.textContent = 'Delete';

        d.onclick = () => run(async () => {

            if (!confirm('Delete this document?'))
                return;

            await remove(view, record.id);

            editing = null;

            form();

            await refresh();

            status('Document deleted: ' + record.id);
        });

        td.append(e, d);

        tr.append(td);

        $('rows').append(tr);
    }

    if (!records.length) {

        const tr = document.createElement('tr');

        const td = document.createElement('td');

        td.colSpan = keys.length + 2;

        td.className = 'empty';

        td.textContent =
            'No records found. Add a record or load sample data.';

        tr.append(td);

        $('rows').append(tr);
    }

    $('hint').textContent =
        `${records.length} matching record(s)`;
}

// DASHBOARD STATISTICS

async function stats() {

    const [s, c] = await Promise.all([
        read('students'),
        read('courses')
    ]);

    $('studentCount').textContent = s.length;

    $('courseCount').textContent = c.length;

    const valid = s.filter(
        x => typeof x.cgpa === 'number'
    );

    $('average').textContent = valid.length
        ? (
            valid.reduce((a, x) => a + x.cgpa, 0)
            / valid.length
        ).toFixed(2)
        : '—';
}

async function refresh() {

    const v = view;
    const f = filter;

    const r = await read(v, f);

    if (v === view && f === filter) {
        render(r);
    }

    await stats();
}

// REAL-TIME LISTENER

function stop() {

    if (unsubscribe) {

        unsubscribe();

        unsubscribe = null;
    }

    $('listen').disabled = false;
    $('stop').disabled = true;
}

function start() {

    stop();

    view = 'students';
    filter = 'all';
    editing = null;

    setupView();

    $('listen').disabled = true;
    $('stop').disabled = false;

    if (demo) {

        const listener = () => {

            if (view === 'students' && filter === 'all') {
                render(getLocal().students);
            }

            stats().catch(fail);

            status('Demo records synchronized.');
        };

        window.addEventListener('storage', listener);

        unsubscribe = () =>
            window.removeEventListener('storage', listener);

        listener();

    } else {

        unsubscribe = onSnapshot(
            collection(db, 'students'),

            snapshot => {

                if (view === 'students' && filter === 'all') {

                    render(
                        snapshot.docs.map(d => ({
                            ...d.data(),
                            id: d.id
                        }))
                    );
                }

                stats().catch(fail);

                status(
                    'Live Firestore snapshot received: ' +
                    new Date().toLocaleTimeString()
                );
            },

            e => {
                fail(e);
                stop();
            }
        );
    }
}

// SIDEBAR NAVIGATION

function setupView() {

    $('search').value = '';

    document.querySelectorAll('.nav').forEach(b => {

        b.classList.toggle(
            'active',
            b.dataset.view === view
        );
    });

    $('sectionLabel').textContent =
        view.toUpperCase() + ' MANAGEMENT';

    $('sectionTitle').textContent =
        view === 'students'
            ? 'Student directory'
            : 'Course catalogue';

    form();

    filterBar();
}

document.querySelectorAll('.nav').forEach(b => {

    b.onclick = () => run(async () => {

        stop();

        view = b.dataset.view;
        filter = 'all';
        editing = null;

        setupView();

        await refresh();
    });
});

// FIXED ADD STUDENT AND ADD COURSE BUTTONS

$('save').type = 'submit';
$('cancel').type = 'button';

$('recordForm').addEventListener(
    'invalid',

    e => {

        status(
            'Please check ' +
            e.target.name +
            ': ' +
            e.target.validationMessage,
            true
        );

        console.warn(
            'Invalid field:',
            e.target.name,
            e.target.validationMessage
        );
    },

    true
);

$('recordForm').onsubmit = async e => {

    e.preventDefault();

    const currentView = view;
    const currentEdit = editing;

    const data = {};

    for (
        const [key, label, type] of schemas[currentView]
    ) {

        const input = $('fields').querySelector(
            `[name="${key}"]`
        );

        const value = input.value.trim();

        if (!value) {

            status('Please complete ' + label, true);

            return;
        }

        data[key] =
            type === 'number'
                ? Number(value)
                : value;
    }

    await run(async () => {

        $('save').disabled = true;

        status(
            'Saving to ' +
            (demo ? 'local storage' : 'Firestore') +
            '...'
        );

        try {

            console.log(
                'Saving collection:',
                currentView
            );

            let id;

            if (currentEdit) {

                id = currentEdit.id;

                await update(currentView, id, data);

            } else {

                id = await create(currentView, data);
            }

            console.log(
                'Write successful. Document ID:',
                id
            );

            editing = null;

            form();

            filter = 'all';

            filterBar();

            status('Document saved successfully: ' + id);

            try {

                await refresh();

            } catch (err) {

                console.error(err);

                status(
                    'Document saved: ' +
                    id +
                    '; refreshing records failed: ' +
                    err.message,
                    true
                );
            }

        } finally {

            $('save').disabled = false;
        }
    });
};

// EXPLICIT BUTTON CONNECTION

$('save').onclick = e => {

    e.preventDefault();

    $('recordForm').requestSubmit();
};

// CANCEL EDITING

$('cancel').onclick = () => {

    editing = null;

    form();
};

// LOAD SAMPLE RECORDS

$('seed').onclick = () => run(async () => {

    status('Loading sample records...');

    const existing = await read(view);

    if (
        existing.length &&
        !confirm('Add another set of sample records?')
    ) {
        status('Sample insertion cancelled.');
        return;
    }

    for (const record of sample[view]) {

        await create(view, record);
    }

    filter = 'all';

    filterBar();

    await refresh();

    status(
        `${sample[view].length} sample ${view} inserted successfully.`
    );
});

// REAL-TIME BUTTONS

$('listen').onclick = () => run(start);

$('stop').onclick = () => {

    stop();

    status('Real-time listener stopped.');
};

window.addEventListener('pagehide', stop);

// INITIALIZE WEBSITE

$('mode').textContent = demo
    ? 'Demo · local data'
    : 'Firestore configured';

setupView();

stop();

run(async () => {

    await refresh();

    status(
        demo
            ? 'Demo mode: local browser storage only.'
            : 'Firestore read successful. Ready for cloud operations.'
    );
});

// SEARCH FUNCTION

$('search').addEventListener(
    'input',
    () => render(displayedRecords)
);

// DARK AND LIGHT MODE

const themeButton = $('themeToggle');

function applyTheme(dark) {

    document.documentElement.dataset.theme =
        dark ? 'dark' : 'light';

    themeButton.textContent =
        dark ? '☀' : '☾';

    themeButton.setAttribute(
        'aria-pressed',
        String(dark)
    );
}

applyTheme(
    localStorage.getItem('campushub-theme') === 'dark'
);

themeButton.onclick = () => {

    const dark =
        document.documentElement.dataset.theme !== 'dark';

    localStorage.setItem(
        'campushub-theme',
        dark ? 'dark' : 'light'
    );

    applyTheme(dark);
};