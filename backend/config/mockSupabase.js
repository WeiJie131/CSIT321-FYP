const crypto = require("crypto");

function makeUuid() {
    return crypto.randomUUID();
}

function nowIso(offsetMs = 0) {
    return new Date(Date.now() + offsetMs).toISOString();
}

// Seeded demo account IDs
const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const ENTHUSIAST_ID = "22222222-2222-4222-8222-222222222222";
const VISITOR_ID = "33333333-3333-4333-8333-333333333333";
const PENDING_ID = "44444444-4444-4444-8444-444444444444";
const PM_ID = "55555555-5555-4555-8555-555555555555";

const authUsers = new Map([
    [
        ADMIN_ID,
        {
            id: ADMIN_ID,
            email: "admin@gardenlens.sg",
            password: "Password123!",
            user_metadata: { full_name: "GardenLens Admin" }
        }
    ],
    [
        PM_ID,
        {
            id: PM_ID,
            email: "pm@gardenlens.sg",
            password: "Password123!",
            user_metadata: { full_name: "Daniel Wong" }
        }
    ],
    [
        ENTHUSIAST_ID,
        {
            id: ENTHUSIAST_ID,
            email: "enthusiast@gardenlens.sg",
            password: "Password123!",
            user_metadata: { full_name: "Mei Ling Tan" }
        }
    ],
    [
        VISITOR_ID,
        {
            id: VISITOR_ID,
            email: "visitor@gardenlens.sg",
            password: "Password123!",
            user_metadata: { full_name: "Alex Lim" }
        }
    ],
    [
        PENDING_ID,
        {
            id: PENDING_ID,
            email: "applicant@gardenlens.sg",
            password: "Password123!",
            user_metadata: { full_name: "Priya Nair" }
        }
    ]
]);

const tables = {
    profiles: [
        {
            id: ADMIN_ID,
            full_name: "GardenLens Admin",
            country: "Singapore",
            resident_status: "local",
            role: "user_admin",
            account_status: "active",
            created_at: nowIso(-86400000 * 10)
        },
        {
            id: PM_ID,
            full_name: "Daniel Wong",
            country: "Singapore",
            resident_status: "local",
            role: "platform_manager",
            account_status: "active",
            created_at: nowIso(-86400000 * 9)
        },
        {
            id: ENTHUSIAST_ID,
            full_name: "Mei Ling Tan",
            country: "Singapore",
            resident_status: "local",
            role: "plant_enthusiast",
            account_status: "active",
            created_at: nowIso(-86400000 * 7)
        },
        {
            id: VISITOR_ID,
            full_name: "Alex Lim",
            country: "Singapore",
            resident_status: "local",
            role: "visitor",
            account_status: "active",
            created_at: nowIso(-86400000 * 3)
        },
        {
            id: PENDING_ID,
            full_name: "Priya Nair",
            country: "Malaysia",
            resident_status: "tourist",
            role: "visitor",
            account_status: "pending",
            created_at: nowIso(-86400000)
        }
    ],
    enthusiast_applications: [
        {
            application_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            user_id: ENTHUSIAST_ID,
            portfolio: "Botany researcher at NUS with 6 years of tropical flora field work.",
            credential_path: "applications/mei-ling-cert.pdf",
            application_status: "approved",
            reviewed_by: ADMIN_ID,
            reviewed_at: nowIso(-86400000 * 6),
            review_notes: "Verified academic credentials.",
            created_at: nowIso(-86400000 * 7)
        },
        {
            application_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            user_id: PENDING_ID,
            portfolio: "Volunteer nature guide and orchid hobbyist documenting native species.",
            credential_path: "applications/priya-portfolio.pdf",
            application_status: "pending",
            reviewed_by: null,
            reviewed_at: null,
            review_notes: null,
            created_at: nowIso(-86400000)
        }
    ],
    rejected_enthusiast_applications: [],
    admin_activity_logs: [
        {
            log_id: makeUuid(),
            activity_type: "account_created",
            affected_user_id: VISITOR_ID,
            affected_user_name: "Alex Lim",
            affected_user_email: "visitor@gardenlens.sg",
            performed_by: VISITOR_ID,
            performed_by_name: "Alex Lim",
            performed_by_email: "visitor@gardenlens.sg",
            reason: null,
            created_at: nowIso(-86400000 * 3)
        },
        {
            log_id: makeUuid(),
            activity_type: "application_approved",
            affected_user_id: ENTHUSIAST_ID,
            affected_user_name: "Mei Ling Tan",
            affected_user_email: "enthusiast@gardenlens.sg",
            performed_by: ADMIN_ID,
            performed_by_name: "GardenLens Admin",
            performed_by_email: "admin@gardenlens.sg",
            reason: "Verified academic credentials.",
            created_at: nowIso(-86400000 * 6)
        }
    ],
    account_deletion_jobs: [],
    storycards: [
        {
            id: 1,
            class_code: "Z1.1",
            record_type: "architecture",
            architecture_type: "Heritage Gate",
            name: "Tanglin Gate",
            scientific_name: null,
            location_in_garden: "Tanglin Core, Napier Road Entrance",
            overview: "Tanglin Gate is the historic main entrance to the Singapore Botanic Gardens, welcoming visitors since the 19th century.",
            flowers: null,
            fruit: null,
            foliage: null,
            geographic_origin: null,
            history: "Built in the early days of the Gardens, Tanglin Gate features distinctive wrought-iron botanical motifs inspired by tropical foliage.",
            fun_facts: "The gate's decorative metalwork reflects Singapore's rich horticultural heritage and marks the start of the Tanglin Core heritage trail.",
            design_features: "Flanking brick pillars crowned with sculpted finials and intricate dark iron gates depicting tropical leaves.",
            significance: "Serves as an iconic threshold to Singapore's first UNESCO World Heritage Site.",
            plaque_information: "Tanglin Gate — Historic Entrance to the Tanglin Core of the Singapore Botanic Gardens.",
            image_path: "/swan-statue.jpg",
            publication_status: "published"
        },
        {
            id: 2,
            class_code: "Z1.2",
            record_type: "plant",
            architecture_type: null,
            name: "Tembusu Tree",
            scientific_name: "Cyrtophyllum fragrans",
            location_in_garden: "Lawn E, Tanglin Core",
            overview: "The Heritage Tembusu is one of Singapore's most celebrated trees, famous for its wide spreading branches and deeply fissured bark.",
            flowers: "Small creamy-white tubular flowers that turn yellow with age and release a sweet fragrance at dusk.",
            fruit: "Small round berries that ripen from green to bright orange-red, attracting birds and fruit bats.",
            foliage: "Glossy, leathery oval green leaves arranged in dense clusters along sturdy twigs.",
            geographic_origin: "Native to Southeast Asia, including Singapore, Peninsular Malaysia, and Indonesia.",
            history: "This iconic Heritage Tree is over 150 years old and famously appears on the reverse of Singapore's $5 portrait note.",
            fun_facts: "Its exceptionally hard, termite-resistant timber was historically prized for traditional chopping blocks and bridges.",
            design_features: null,
            significance: null,
            plaque_information: null,
            image_path: "/swan-statue.jpg",
            publication_status: "published"
        },
        {
            id: 3,
            class_code: "Z1.3",
            record_type: "architecture",
            architecture_type: "Colonial Heritage Building",
            name: "Holttum Hall",
            scientific_name: null,
            location_in_garden: "Tanglin Core, near Botany Centre",
            overview: "Holttum Hall is a conserved colonial-era building named in honour of Professor Eric Holttum, former Director of the Singapore Botanic Gardens.",
            flowers: null,
            fruit: null,
            foliage: null,
            geographic_origin: null,
            history: "Constructed in 1921, it served as the Gardens' main laboratory and office where groundbreaking orchid hybridisation took place.",
            fun_facts: "Professor Holttum pioneered sterile agar-flask orchid breeding techniques here in the 1920s, launching Singapore's orchid industry.",
            design_features: "Classic tropical colonial architecture with deep verandas, louvred shutters, and high ceilings for natural ventilation.",
            significance: "Now houses the Singapore Botanic Gardens Heritage Museum celebrating over 160 years of botanical history.",
            plaque_information: "Holttum Hall (1921) — Named after Professor R. E. Holttum, Director 1925–1949.",
            image_path: "/login-image.jpg",
            publication_status: "published"
        },
        {
            id: 4,
            class_code: "Z1.4",
            record_type: "plant",
            architecture_type: null,
            name: "Frangipani",
            scientific_name: "Plumeria rubra",
            location_in_garden: "Sun Garden & Tanglin Core Walkways",
            overview: "Frangipani is a beloved tropical ornamental tree admired for its pinwheel-shaped blossoms and sweet citrus-floral scent.",
            flowers: "Five-petalled waxy blooms in shades of white, yellow, pink, and crimson with a golden throat.",
            fruit: "Twin elongated leathery pods that split open when mature to release winged seeds.",
            foliage: "Large, oblong dark green leaves spirally clustered at the tips of thick, succulent branches.",
            geographic_origin: "Native to Mexico, Central America, and Venezuela; widely naturalised across Southeast Asia.",
            history: "Introduced to Singapore in the 19th century, Frangipani quickly became a signature flowering tree in local parks and gardens.",
            fun_facts: "Despite their strong fragrance, Frangipani flowers produce no nectar—they trick night-flying sphinx moths into pollinating them.",
            design_features: null,
            significance: null,
            plaque_information: null,
            image_path: "/swan-statue.jpg",
            publication_status: "published"
        },
        {
            id: 5,
            class_code: "Z1.5",
            record_type: "plant",
            architecture_type: null,
            name: "Cannonball Tree",
            scientific_name: "Couroupita guianensis",
            location_in_garden: "Near Swan Lake & Bandstand",
            overview: "The Cannonball Tree is a dramatic tropical tree whose showy flowers and heavy spherical fruits grow directly from its main trunk.",
            flowers: "Large, fragrant waxy blossoms with coral-pink to scarlet petals and a curved hood of creamy stamens.",
            fruit: "Heavy, woody brown spheres up to 20 cm wide that resemble old-fashioned cannonballs.",
            foliage: "Long, oblong leaves clustered at branch ends that shed and regrow rapidly throughout the year.",
            geographic_origin: "Native to the rainforests of Central and South America, especially the Amazon basin.",
            history: "Planted widely in botanical collections across tropical Asia for its striking cauliflorous habit and sacred cultural associations.",
            fun_facts: "Its flowers emit a rich fragrance strongest in the morning and evening to attract bees and bats.",
            design_features: null,
            significance: null,
            plaque_information: null,
            image_path: "/swan-statue.jpg",
            publication_status: "published"
        },
        {
            id: 6,
            class_code: "Z1.6",
            record_type: "plant",
            architecture_type: null,
            name: "Vanda Miss Joaquim",
            scientific_name: "Papilionanthe Miss Joaquim",
            location_in_garden: "National Orchid Garden",
            overview: "Vanda Miss Joaquim is Singapore's National Flower, chosen in 1981 for its resilience, vibrancy, and year-round flowering.",
            flowers: "Delicate violet-rose petals flanking a rich magenta-purple and fiery orange lip.",
            fruit: "Slender ribbed capsules containing thousands of microscopic dust-like seeds.",
            foliage: "Cylindrical, pencil-thick green leaves adapted to full tropical sunshine.",
            geographic_origin: "Bred in Singapore in 1893 by horticulturist Agnes Joaquim from two Asian orchid species.",
            history: "First registered at Kew Gardens by Henry Ridley, then Director of the Singapore Botanic Gardens, in 1893.",
            fun_facts: "Unlike many shade-loving orchids, this hardy hybrid thrives in full equatorial sunlight and blooms continuously.",
            design_features: null,
            significance: null,
            plaque_information: null,
            image_path: "/swan-statue.jpg",
            publication_status: "published"
        }
    ],
    contributions: [
        {
            id: 1,
            action_type: "edit",
            storycard_id: 4,
            submitted_by: ENTHUSIAST_ID,
            section_name: "fun_facts",
            original_text: "Despite their strong fragrance, Frangipani flowers produce no nectar—they trick night-flying sphinx moths into pollinating them.",
            proposed_text: "Despite their strong evening fragrance, Frangipani flowers contain no nectar and rely on deceptive pollination by sphinx moths. Its milky latex sap also acts as a natural defence against herbivores.",
            reference_url: "https://www.nparks.gov.sg",
            status: "pending",
            created_at: nowIso(-3600000 * 5),
            reviewed_at: null,
            rejection_reason: null
        },
        {
            id: 2,
            action_type: "add",
            storycard_id: null,
            submitted_by: ENTHUSIAST_ID,
            section_name: "new_storycard",
            original_text: null,
            proposed_text: "Add new plant storycard: Raintree (Samanea saman)",
            proposed_storycard: {
                name: "Raintree",
                scientific_name: "Samanea saman",
                class_code: "Z1.7",
                record_type: "plant",
                location_in_garden: "Symphony Lake & Palm Valley",
                overview: "The Raintree is a majestic umbrella-crowned tropical tree celebrated for providing cool shade across Singapore's gardens.",
                flowers: "Delicate pink-and-white powder-puff flower heads with long silky stamens.",
                fruit: "Flat, dark brown woody pods filled with sweet, sticky pulp.",
                foliage: "Bipinnate compound leaves whose leaflets fold together at dusk and before rain.",
                geographic_origin: "Native to Central and South America; widely planted across tropical Singapore.",
                history: "Introduced to Singapore in 1876 and planted along major heritage roads and lawns.",
                fun_facts: "Its leaflets fold up on cloudy days and at night, allowing rain to pass through to the grass below—giving the Raintree its name."
            },
            reference_url: "https://www.nparks.gov.sg/florafaunaweb",
            status: "pending",
            created_at: nowIso(-3600000 * 3),
            reviewed_at: null,
            rejection_reason: null
        },
        {
            id: 3,
            action_type: "edit",
            storycard_id: 2,
            submitted_by: ENTHUSIAST_ID,
            section_name: "flowers",
            original_text: "Small creamy-white flowers.",
            proposed_text: "Small creamy-white tubular flowers that turn yellow with age and release a sweet fragrance at dusk.",
            reference_url: "https://www.nparks.gov.sg",
            status: "approved",
            created_at: nowIso(-86400000 * 2),
            reviewed_at: nowIso(-86400000 * 1.5),
            rejection_reason: null
        },
        {
            id: 4,
            action_type: "add",
            storycard_id: null,
            submitted_by: ENTHUSIAST_ID,
            section_name: "new_storycard",
            original_text: null,
            proposed_text: "Add new plant storycard: Lipstick Palm",
            proposed_storycard: {
                name: "Lipstick Palm",
                scientific_name: "Cyrtostachys renda",
                class_code: "Z1.8",
                record_type: "plant",
                overview: "A striking tropical palm known for its bright scarlet crownshafts."
            },
            reference_url: null,
            status: "rejected",
            created_at: nowIso(-86400000 * 3),
            reviewed_at: nowIso(-86400000 * 2.5),
            rejection_reason: "Please provide verified location details in the Gardens and a botanical reference URL."
        }
    ],
    feedback: [
        {
            id: 1,
            user_id: VISITOR_ID,
            comments: "The storycard for Tembusu Tree was super informative! Would love more trail tips around Swan Lake.",
            status: "new",
            created_at: nowIso(-3600000 * 4)
        },
        {
            id: 2,
            user_id: ENTHUSIAST_ID,
            comments: "Suggest adding seasonal blooming months on orchid storycards so enthusiasts know the best time to visit.",
            status: "new",
            created_at: nowIso(-3600000 * 2)
        },
        {
            id: 3,
            user_id: VISITOR_ID,
            comments: "Camera scan recognised Frangipani accurately on the first try!",
            status: "reviewed",
            created_at: nowIso(-86400000)
        }
    ],
    favourites: [
        {
            id: 1,
            user_id: VISITOR_ID,
            storycard_id: 4,
            created_at: nowIso(-3600000 * 2)
        }
    ],
    recognition_history: [
        {
            id: 1,
            user_id: VISITOR_ID,
            class_code: "Z1.4",
            class_name: "Z1.4_Frangipani",
            display_name: "Frangipani",
            confidence: 0.91,
            storycard_id: 4,
            image_data: null,
            recognised_at: nowIso(-3600000 * 6)
        }
    ]
};

const autoIds = {
    storycards: 7,
    contributions: 5,
    feedback: 4,
    favourites: 2,
    recognition_history: 2
};

const storageBuckets = new Map();

function clone(val) {
    return val === undefined ? undefined : JSON.parse(JSON.stringify(val));
}

function getBucket(name) {
    if (!storageBuckets.has(name)) {
        storageBuckets.set(name, new Map());
    }
    return storageBuckets.get(name);
}

function parseSelectRelations(selectStr) {
    if (!selectStr) return [];
    const relations = [];
    const regex = /(\w+)\s*\(([\s\S]*?)\)/g;
    let match;
    while ((match = regex.exec(selectStr)) !== null) {
        relations.push(match[1]);
    }
    return relations;
}

function attachRelations(row, tableName, relations) {
    const copy = clone(row);
    if (tableName === "favourites" && relations.includes("storycards")) {
        const sc = tables.storycards.find((s) => s.id === row.storycard_id) || null;
        copy.storycards = sc ? clone(sc) : null;
    }
    if (tableName === "contributions" && relations.includes("storycards")) {
        const sc = tables.storycards.find((s) => s.id === row.storycard_id) || null;
        copy.storycards = sc ? { name: sc.name, class_code: sc.class_code } : null;
    }
    return copy;
}

function matchIlike(value, pattern) {
    if (value == null) return false;
    const str = String(value).toLowerCase();
    let clean = String(pattern || "").trim();
    if (clean.startsWith('"') && clean.endsWith('"')) {
        clean = clean.slice(1, -1);
    }
    clean = clean.replace(/^\\%/, "%").replace(/\\%$/, "%");
    const needle = clean.replace(/^%|%$/g, "").replace(/\\%/g, "%").replace(/\\_/g, "_").toLowerCase();
    return str.includes(needle);
}

function splitOrClauses(expr) {
    const clauses = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < expr.length; i++) {
        const ch = expr[i];
        if (ch === '"' && expr[i - 1] !== "\\") {
            inQuotes = !inQuotes;
            current += ch;
        } else if (ch === "," && !inQuotes) {
            clauses.push(current.trim());
            current = "";
        } else {
            current += ch;
        }
    }
    if (current.trim()) clauses.push(current.trim());
    return clauses;
}

class QueryBuilder {
    constructor(tableName) {
        this.tableName = tableName;
        this.op = "select";
        this.selectStr = "*";
        this.selectOpts = {};
        this.filters = [];
        this.orders = [];
        this.limitCount = null;
        this.rangeBounds = null;
        this.singleMode = null;
        this.payload = null;
        this.upsertOpts = null;
    }

    select(columns = "*", options = {}) {
        if (this.op === "select") {
            this.selectStr = columns;
            this.selectOpts = options || {};
        } else {
            this.returnSelect = columns;
        }
        return this;
    }

    insert(rows) {
        this.op = "insert";
        this.payload = Array.isArray(rows) ? rows : [rows];
        return this;
    }

    upsert(rows, opts = {}) {
        this.op = "upsert";
        this.payload = Array.isArray(rows) ? rows : [rows];
        this.upsertOpts = opts;
        return this;
    }

    update(updates) {
        this.op = "update";
        this.payload = updates;
        return this;
    }

    delete() {
        this.op = "delete";
        return this;
    }

    eq(col, val) {
        this.filters.push((row) => row[col] === val);
        return this;
    }

    neq(col, val) {
        this.filters.push((row) => row[col] !== val);
        return this;
    }

    gte(col, val) {
        this.filters.push((row) => String(row[col] ?? "") >= String(val));
        return this;
    }

    lt(col, val) {
        this.filters.push((row) => String(row[col] ?? "") < String(val));
        return this;
    }

    ilike(col, pattern) {
        this.filters.push((row) => matchIlike(row[col], pattern));
        return this;
    }

    or(expr) {
        const clauses = splitOrClauses(expr);
        this.filters.push((row) =>
            clauses.some((clause) => {
                const firstDot = clause.indexOf(".");
                const secondDot = clause.indexOf(".", firstDot + 1);
                if (firstDot === -1 || secondDot === -1) return false;
                const col = clause.slice(0, firstDot);
                const op = clause.slice(firstDot + 1, secondDot);
                const val = clause.slice(secondDot + 1);
                if (op === "ilike") return matchIlike(row[col], val);
                if (op === "eq") return String(row[col]) === val;
                return false;
            })
        );
        return this;
    }

    order(col, { ascending = true } = {}) {
        this.orders.push({ col, ascending });
        return this;
    }

    limit(n) {
        this.limitCount = n;
        return this;
    }

    range(from, to) {
        this.rangeBounds = [from, to];
        return this;
    }

    maybeSingle() {
        this.singleMode = "maybeSingle";
        return this;
    }

    single() {
        this.singleMode = "single";
        return this;
    }

    _execute() {
        const rows = tables[this.tableName];
        if (!rows) {
            return { data: null, error: { message: `Unknown table: ${this.tableName}` } };
        }

        if (this.op === "insert") {
            const inserted = this.payload.map((item) => {
                const record = clone(item);
                if (autoIds[this.tableName] !== undefined && record.id == null) {
                    record.id = autoIds[this.tableName]++;
                }
                if (this.tableName === "enthusiast_applications" && !record.application_id) {
                    record.application_id = makeUuid();
                }
                if (this.tableName === "admin_activity_logs" && !record.log_id) {
                    record.log_id = makeUuid();
                }
                if (this.tableName === "account_deletion_jobs" && !record.deletion_id) {
                    record.deletion_id = makeUuid();
                }
                if (!record.created_at && this.tableName !== "recognition_history") {
                    record.created_at = nowIso();
                }
                if (this.tableName === "recognition_history" && !record.recognised_at) {
                    record.recognised_at = nowIso();
                }
                if (this.tableName === "feedback" && !record.status) {
                    record.status = "new";
                }
                rows.push(record);
                return clone(record);
            });
            if (this.singleMode) {
                return { data: inserted[0] ?? null, error: null };
            }
            return { data: inserted, error: null };
        }

        if (this.op === "upsert") {
            const upserted = this.payload.map((item) => {
                const record = clone(item);
                if (this.tableName === "favourites") {
                    const existing = rows.find(
                        (r) => r.user_id === record.user_id && r.storycard_id === record.storycard_id
                    );
                    if (existing) {
                        if (!this.upsertOpts?.ignoreDuplicates) {
                            Object.assign(existing, record);
                        }
                        return clone(existing);
                    }
                    record.id = autoIds.favourites++;
                    record.created_at = nowIso();
                    rows.push(record);
                    return clone(record);
                }
                rows.push(record);
                return clone(record);
            });
            return { data: upserted, error: null };
        }

        if (this.op === "update") {
            const updated = [];
            for (const row of rows) {
                if (this.filters.every((fn) => fn(row))) {
                    Object.assign(row, clone(this.payload));
                    updated.push(clone(row));
                }
            }
            if (this.singleMode === "single") {
                if (updated.length === 0) {
                    return { data: null, error: { message: "Row not found." } };
                }
                return { data: updated[0], error: null };
            }
            if (this.singleMode === "maybeSingle") {
                return { data: updated[0] ?? null, error: null };
            }
            return { data: updated, error: null };
        }

        if (this.op === "delete") {
            const kept = [];
            const deleted = [];
            for (const row of rows) {
                if (this.filters.every((fn) => fn(row))) {
                    deleted.push(clone(row));
                } else {
                    kept.push(row);
                }
            }
            tables[this.tableName] = kept;
            return { data: deleted, error: null };
        }

        // SELECT
        let matched = rows.filter((row) => this.filters.every((fn) => fn(row)));
        const count = matched.length;

        if (this.orders.length > 0) {
            matched = [...matched].sort((a, b) => {
                for (const { col, ascending } of this.orders) {
                    const av = a[col];
                    const bv = b[col];
                    if (av === bv) continue;
                    if (av == null) return ascending ? -1 : 1;
                    if (bv == null) return ascending ? 1 : -1;
                    const cmp = av < bv ? -1 : 1;
                    return ascending ? cmp : -cmp;
                }
                return 0;
            });
        }

        if (this.rangeBounds) {
            const [from, to] = this.rangeBounds;
            matched = matched.slice(from, to + 1);
        }

        if (this.limitCount != null) {
            matched = matched.slice(0, this.limitCount);
        }

        if (this.selectOpts?.head) {
            return { data: null, count, error: null };
        }

        const relations = parseSelectRelations(this.selectStr);
        const resultRows = matched.map((row) =>
            attachRelations(row, this.tableName, relations)
        );

        if (this.singleMode === "single") {
            if (resultRows.length === 0) {
                return { data: null, error: { message: "Row not found." } };
            }
            return { data: resultRows[0], error: null };
        }

        if (this.singleMode === "maybeSingle") {
            return { data: resultRows[0] ?? null, error: null };
        }

        return {
            data: resultRows,
            count: this.selectOpts?.count === "exact" ? count : undefined,
            error: null
        };
    }

    then(resolve, reject) {
        try {
            const result = this._execute();
            return Promise.resolve(result).then(resolve, reject);
        } catch (err) {
            return Promise.reject(err).then(resolve, reject);
        }
    }
}

function findAuthUserByEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    for (const user of authUsers.values()) {
        if (user.email.toLowerCase() === normalized) {
            return user;
        }
    }
    return null;
}

function getProfileById(id) {
    return tables.profiles.find((p) => p.id === id) || null;
}

const mockSupabase = {
    isMock: true,

    from(tableName) {
        return new QueryBuilder(tableName);
    },

    auth: {
        async getUser(token) {
            if (typeof token !== "string" || !token.startsWith("mock-token:")) {
                return { data: { user: null }, error: { message: "Invalid token" } };
            }
            const userId = token.slice("mock-token:".length);
            const user = authUsers.get(userId);
            if (!user) {
                return { data: { user: null }, error: { message: "User not found" } };
            }
            return {
                data: {
                    user: {
                        id: user.id,
                        email: user.email,
                        user_metadata: user.user_metadata
                    }
                },
                error: null
            };
        },

        admin: {
            async listUsers({ page = 1, perPage = 100 } = {}) {
                const all = Array.from(authUsers.values()).map((u) => ({
                    id: u.id,
                    email: u.email,
                    user_metadata: u.user_metadata
                }));
                const start = (page - 1) * perPage;
                return {
                    data: { users: all.slice(start, start + perPage) },
                    error: null
                };
            },

            async getUserById(userId) {
                const user = authUsers.get(userId);
                if (!user) {
                    return {
                        data: { user: null },
                        error: { code: "user_not_found", status: 404, message: "User not found" }
                    };
                }
                return {
                    data: {
                        user: {
                            id: user.id,
                            email: user.email,
                            user_metadata: user.user_metadata
                        }
                    },
                    error: null
                };
            },

            async createUser({ email, password, user_metadata = {} }) {
                if (findAuthUserByEmail(email)) {
                    return {
                        data: { user: null },
                        error: { message: "An account with this email already exists." }
                    };
                }
                const id = makeUuid();
                const authUser = {
                    id,
                    email: email.trim(),
                    password,
                    user_metadata
                };
                authUsers.set(id, authUser);

                const isEnthusiast = Boolean(user_metadata.plant_enthusiast);
                tables.profiles.push({
                    id,
                    full_name: user_metadata.full_name || "Visitor",
                    country: user_metadata.country || "Singapore",
                    resident_status: user_metadata.resident_status || "local",
                    role: "visitor",
                    account_status: isEnthusiast ? "pending" : "active",
                    created_at: nowIso()
                });

                return {
                    data: {
                        user: {
                            id: authUser.id,
                            email: authUser.email,
                            user_metadata: authUser.user_metadata
                        }
                    },
                    error: null
                };
            },

            async deleteUser(userId) {
                if (!authUsers.has(userId)) {
                    return { error: { code: "user_not_found", message: "User not found" } };
                }
                authUsers.delete(userId);
                return { error: null };
            }
        }
    },

    storage: {
        from(bucketName) {
            const bucket = getBucket(bucketName);
            return {
                async upload(filePath, buffer, opts = {}) {
                    bucket.set(filePath, { buffer, contentType: opts.contentType || "application/octet-stream" });
                    return { data: { path: filePath }, error: null };
                },
                async remove(paths) {
                    for (const p of paths || []) {
                        bucket.delete(p);
                    }
                    return { data: {}, error: null };
                },
                async createSignedUrl(filePath) {
                    return {
                        data: {
                            signedUrl: `/api/mock-auth/storage/${encodeURIComponent(bucketName)}/${encodeURIComponent(filePath)}`
                        },
                        error: null
                    };
                }
            };
        }
    },

    async rpc(fnName, params = {}) {
        if (fnName === "review_enthusiast_application") {
            const { p_application_id, p_admin_id, p_decision, p_reason } = params;
            const app = tables.enthusiast_applications.find(
                (a) => a.application_id === p_application_id
            );
            if (!app) return { data: null, error: { message: "Application not found." } };
            if (app.application_status !== "pending") {
                return { data: null, error: { message: "This application has already been reviewed." } };
            }
            const adminProfile = getProfileById(p_admin_id);
            const adminAuth = authUsers.get(p_admin_id);
            if (!adminProfile || adminProfile.role !== "user_admin") {
                return { data: null, error: { message: "User Admin access is required." } };
            }
            const applicantProfile = getProfileById(app.user_id);
            const applicantAuth = authUsers.get(app.user_id);
            if (!applicantProfile) {
                return { data: null, error: { message: "Applicant account not found." } };
            }

            const reviewedAt = nowIso();
            app.reviewed_by = p_admin_id;
            app.reviewed_at = reviewedAt;
            app.review_notes = p_reason || null;

            if (p_decision === "approve") {
                app.application_status = "approved";
                applicantProfile.role = "plant_enthusiast";
                applicantProfile.account_status = "active";
                tables.admin_activity_logs.push({
                    log_id: makeUuid(),
                    activity_type: "application_approved",
                    affected_user_id: applicantProfile.id,
                    affected_user_name: applicantProfile.full_name,
                    affected_user_email: applicantAuth?.email || "",
                    performed_by: p_admin_id,
                    performed_by_name: adminProfile.full_name,
                    performed_by_email: adminAuth?.email || "",
                    reason: p_reason || null,
                    created_at: reviewedAt
                });
                return { data: clone(app), error: null };
            }

            if (p_decision === "reject") {
                if (!p_reason) {
                    return { data: null, error: { message: "A rejection reason is required." } };
                }
                app.application_status = "rejected";
                applicantProfile.account_status = "rejected";
                const archived = {
                    application_id: app.application_id,
                    user_id: app.user_id,
                    full_name: applicantProfile.full_name,
                    email: applicantAuth?.email || "",
                    country: applicantProfile.country,
                    resident_status: applicantProfile.resident_status,
                    portfolio: app.portfolio,
                    credential_path: app.credential_path,
                    reviewed_by: p_admin_id,
                    reviewer_name: adminProfile.full_name,
                    reviewed_at: reviewedAt,
                    review_notes: p_reason,
                    created_at: app.created_at,
                    account_deleted_at: null
                };
                tables.rejected_enthusiast_applications.push(archived);
                tables.admin_activity_logs.push({
                    log_id: makeUuid(),
                    activity_type: "application_rejected",
                    affected_user_id: applicantProfile.id,
                    affected_user_name: applicantProfile.full_name,
                    affected_user_email: applicantAuth?.email || "",
                    performed_by: p_admin_id,
                    performed_by_name: adminProfile.full_name,
                    performed_by_email: adminAuth?.email || "",
                    reason: p_reason,
                    created_at: reviewedAt
                });
                return {
                    data: { ...clone(app), requires_account_deletion: true },
                    error: null
                };
            }

            return { data: null, error: { message: "Invalid review decision." } };
        }

        if (fnName === "manage_user_account_status") {
            const { p_user_id, p_admin_id, p_action, p_reason } = params;
            const userProfile = getProfileById(p_user_id);
            const adminProfile = getProfileById(p_admin_id);
            const userAuth = authUsers.get(p_user_id);
            const adminAuth = authUsers.get(p_admin_id);

            if (!adminProfile || adminProfile.role !== "user_admin") {
                return { data: null, error: { message: "User Admin access is required." } };
            }
            if (!userProfile) {
                return { data: null, error: { message: "User account not found." } };
            }
            if (userProfile.role === "user_admin") {
                return { data: null, error: { message: "User Admin accounts cannot be suspended or unsuspended." } };
            }
            if (p_action === "suspend") {
                if (userProfile.account_status !== "active") {
                    return { data: null, error: { message: "Only active accounts can be suspended." } };
                }
                userProfile.account_status = "suspended";
                tables.admin_activity_logs.push({
                    log_id: makeUuid(),
                    activity_type: "account_suspended",
                    affected_user_id: userProfile.id,
                    affected_user_name: userProfile.full_name,
                    affected_user_email: userAuth?.email || "",
                    performed_by: p_admin_id,
                    performed_by_name: adminProfile.full_name,
                    performed_by_email: adminAuth?.email || "",
                    reason: p_reason,
                    created_at: nowIso()
                });
                return { data: clone(userProfile), error: null };
            }
            if (p_action === "unsuspend") {
                if (userProfile.account_status !== "suspended") {
                    return { data: null, error: { message: "Only suspended accounts can be unsuspended." } };
                }
                userProfile.account_status = "active";
                tables.admin_activity_logs.push({
                    log_id: makeUuid(),
                    activity_type: "account_unsuspended",
                    affected_user_id: userProfile.id,
                    affected_user_name: userProfile.full_name,
                    affected_user_email: userAuth?.email || "",
                    performed_by: p_admin_id,
                    performed_by_name: adminProfile.full_name,
                    performed_by_email: adminAuth?.email || "",
                    reason: p_reason || null,
                    created_at: nowIso()
                });
                return { data: clone(userProfile), error: null };
            }
            return { data: null, error: { message: "Invalid account action." } };
        }

        if (fnName === "prepare_user_account_deletion") {
            const { p_user_id, p_admin_id } = params;
            const userProfile = getProfileById(p_user_id);
            const adminProfile = getProfileById(p_admin_id);
            const userAuth = authUsers.get(p_user_id);
            const app = tables.enthusiast_applications.find((a) => a.user_id === p_user_id);
            if (!userProfile) return { data: null, error: { message: "User account not found." } };
            if (userProfile.role === "user_admin") {
                return { data: null, error: { message: "User Admin accounts cannot be deleted." } };
            }
            const job = {
                deletion_id: makeUuid(),
                user_id: p_user_id,
                full_name: userProfile.full_name,
                email: userAuth?.email || "",
                role: userProfile.role,
                previous_account_status: userProfile.account_status,
                deletion_status: "pending",
                requested_by: p_admin_id,
                requested_by_name: adminProfile?.full_name || "Admin",
                credential_path: app?.credential_path || null,
                auth_deleted_at: null,
                storage_deleted_at: null,
                completed_at: null,
                last_error: null,
                created_at: nowIso(),
                updated_at: nowIso()
            };
            tables.account_deletion_jobs.push(job);
            return { data: clone(job), error: null };
        }

        if (fnName === "complete_user_account_deletion") {
            const { p_deletion_id } = params;
            const job = tables.account_deletion_jobs.find((j) => j.deletion_id === p_deletion_id);
            if (!job) return { data: null, error: { message: "Deletion job not found." } };
            const adminProfile = getProfileById(job.requested_by);
            const adminAuth = authUsers.get(job.requested_by);

            job.deletion_status = "completed";
            job.completed_at = nowIso();
            job.updated_at = job.completed_at;

            tables.profiles = tables.profiles.filter((p) => p.id !== job.user_id);
            tables.favourites = tables.favourites.filter((f) => f.user_id !== job.user_id);
            tables.recognition_history = tables.recognition_history.filter((h) => h.user_id !== job.user_id);
            tables.enthusiast_applications = tables.enthusiast_applications.filter((a) => a.user_id !== job.user_id);

            tables.admin_activity_logs.push({
                log_id: makeUuid(),
                activity_type: "account_deleted",
                affected_user_id: job.user_id,
                affected_user_name: job.full_name,
                affected_user_email: job.email,
                performed_by: job.requested_by || ADMIN_ID,
                performed_by_name: adminProfile?.full_name || job.requested_by_name,
                performed_by_email: adminAuth?.email || "admin@gardenlens.sg",
                reason: null,
                created_at: job.completed_at
            });
            return { data: clone(job), error: null };
        }

        if (fnName === "get_activity_log_admins") {
            const admins = tables.profiles
                .filter((p) => p.role === "user_admin")
                .map((p) => ({
                    id: p.id,
                    full_name: p.full_name,
                    email: authUsers.get(p.id)?.email || ""
                }));
            return { data: admins, error: null };
        }

        return { data: null, error: { message: `Unknown RPC: ${fnName}` } };
    },

    _mockHelpers: {
        authenticate(email, password) {
            const authUser = findAuthUserByEmail(email);
            if (!authUser || authUser.password !== password) {
                return null;
            }
            const profile = getProfileById(authUser.id);
            return {
                access_token: `mock-token:${authUser.id}`,
                user: {
                    id: authUser.id,
                    email: authUser.email,
                    user_metadata: authUser.user_metadata
                },
                profile: profile ? clone(profile) : null
            };
        },
        getStorageFile(bucketName, filePath) {
            return getBucket(bucketName).get(filePath) || null;
        }
    }
};

module.exports = mockSupabase;
