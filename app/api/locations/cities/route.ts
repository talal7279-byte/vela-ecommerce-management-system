
import { NextResponse } from "next/server";
import {
  getCountries,
  getAllCitiesOfCountry,
} from "@countrystatecity/countries";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const countryCode =
      typeof body.countryCode === "string"
        ? body.countryCode.trim().toUpperCase()
        : "";

    if (!/^[A-Z]{2}$/.test(countryCode)) {
      return NextResponse.json(
        { error: "Please select a valid country." },
        { status: 400 }
      );
    }

    const countries = await getCountries();

    if (!countries.some((country) => country.iso2 === countryCode)) {
      return NextResponse.json(
        { error: "Country not found." },
        { status: 404 }
      );
    }

    const data = await getAllCitiesOfCountry(countryCode);

    const cities = [
      ...new Set(
        data
          .map((city) => city.name.trim())
          .filter(Boolean)
      ),
    ].sort((a, b) => a.localeCompare(b));

    console.log(
      "CITY API DEBUG:",
      countryCode,
      "Cities:",
      cities.length
    );

    return NextResponse.json({ cities });
  } catch (error) {
    console.error("Cities API error:", error);

    return NextResponse.json(
      { error: "Unable to load cities." },
      { status: 500 }
    );
  }
}
