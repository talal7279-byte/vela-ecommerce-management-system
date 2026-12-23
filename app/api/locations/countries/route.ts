
import { NextResponse } from "next/server";
import { getCountries } from "@countrystatecity/countries";

export async function GET() {
  try {
    const data = await getCountries();

    const countries = data
      .map((country) => ({
        name: country.name,
        code: country.iso2,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({ countries });
  } catch (error) {
    console.error("Countries API error:", error);

    return NextResponse.json(
      { error: "Unable to load countries." },
      { status: 500 }
    );
  }
}
