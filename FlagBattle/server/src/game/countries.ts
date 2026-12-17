export const countries = [
    "Argentina",
    "Australia",
    "Brazil",
    "Canada",
    "China",
    "Denmark",
    "Egypt",
    "Finland",
    "France",
    "Germany",
    "Greece",
    "India",
    "Italy",
    "Japan",
    "Mexico",
    "Netherlands",
    "Norway",
    "Poland",
    "Portugal",
    "Russia",
    "South Korea",
    "Spain",
    "Sweden",
    "Switzerland",
    "United Kingdom",
    "United States"
];

export const getRandomCountry = (excluded?: string) => {
    const availableCountries = countries.filter(
        country => country !== excluded
    );

    return availableCountries[
        Math.floor(Math.random() * availableCountries.length)
    ];
};