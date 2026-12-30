// Trail definitions. Class codes match the ML model (classes_v3_2.json)
// and the class_code column of the storycards table.

const TRAILS = {
    ginger: {
        id: "ginger",
        title: "Ginger Garden",
        plants: [
            { classCode: "Z2.1", name: "Lobster Claw" },
            { classCode: "Z2.2", name: "African Spiral Flag" },
            { classCode: "Z2.3", name: "Crepe Ginger" },
            { classCode: "Z2.4", name: "Ginger Garden Waterfall" },
            { classCode: "Z2.5", name: "Heliconia Pink Flamingo" },
            { classCode: "Z2.6", name: "Red Wing" },
            { classCode: "Z2.7", name: "Temptress Heliconia" },
            { classCode: "Z2.8", name: "Red Button Ginger" },
            { classCode: "Z2.9", name: "Torch Ginger" }
        ]
    },
    symphony: {
        id: "symphony",
        title: "Symphony Trail",
        plants: [
            { classCode: "Z3.1", name: "Amazon Water Lily" },
            { classCode: "Z3.2", name: "Black Magic Elephant Ear" },
            { classCode: "Z3.3", name: "Orchid Ginger" },
            { classCode: "Z3.4", name: "Highland Betel Nut Palm" },
            { classCode: "Z3.5", name: "Parrot Beak" },
            { classCode: "Z3.6", name: "Symphony Lake" },
            { classCode: "Z3.7", name: "Tropical Water Lily" },
            { classCode: "Z3.8", name: "Symphony Stage" },
            { classCode: "Z3.9", name: "Willow Leaved Fig" }
        ]
    }
};

// How many plants each game asks the visitor to find
const PLANTS_PER_GAME = 3;

module.exports = { TRAILS, PLANTS_PER_GAME };
