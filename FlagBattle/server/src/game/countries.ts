
export interface Country {
    name: string;
    code: string;
}

export const countries: Country[] = [
    { name: "Argentina", code: "ar" },
    { name: "Australia", code: "au" },
    { name: "Brazil", code: "br" },
    { name: "Canada", code: "ca" },
    { name: "China", code: "cn" },
    { name: "Denmark", code: "dk" },
    { name: "Egypt", code: "eg" },
    { name: "Finland", code: "fi" },
    { name: "France", code: "fr" },
    { name: "Germany", code: "de" },
    { name: "Greece", code: "gr" },
    { name: "India", code: "in" },
    { name: "Italy", code: "it" },
    { name: "Japan", code: "jp" },
    { name: "Mexico", code: "mx" },
    { name: "Netherlands", code: "nl" },
    { name: "Norway", code: "no" },
    { name: "Poland", code: "pl" },
    { name: "Portugal", code: "pt" },
    { name: "Russia", code: "ru" },
    { name: "South Korea", code: "kr" },
    { name: "Spain", code: "es" },
    { name: "Sweden", code: "se" },
    { name: "Switzerland", code: "ch" },
    { name: "United Kingdom", code: "gb" },
    { name: "United States", code: "us" }
];

export const getRandomCountry = (excluded?: string): Country => {
    const availableCountries = countries.filter(
        country => country.name !== excluded
    );

    return availableCountries[
        Math.floor(Math.random() * availableCountries.length)
    ];
};
