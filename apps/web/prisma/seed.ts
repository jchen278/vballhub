import "dotenv/config";
import { PrismaClient, Surface } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const VANCOUVER_VENUES: {
    name: string;
    address: string;
    neighborhood: string;
    latitude: number;
    longitude: number;
    surface: Surface;
}[] = [
        {
            name: "Harry Jerome Community Recreation Centre",
            address: "123 23rd St E, North Vancouver, BC",
            neighborhood: "North Vancouver",
            latitude: 49.3301,
            longitude: -123.0706,
            surface: "indoor",
        },
        {
            name: "Killarney Community Centre",
            address: "6260 Killarney St, Vancouver, BC",
            neighborhood: "Killarney",
            latitude: 49.2275,
            longitude: -123.0439,
            surface: "indoor",
        },
        {
            name: "Byrne Creek Community School",
            address: "7777 18th St, Burnaby, BC",
            neighborhood: "Edmonds",
            latitude: 49.2179,
            longitude: -122.9562,
            surface: "indoor",
        },
        {
            name: "UBC War Memorial Gym",
            address: "6081 University Blvd, Vancouver, BC",
            neighborhood: "UBC",
            latitude: 49.2669,
            longitude: -123.2496,
            surface: "indoor",
        },
    ];

async function main() {
    console.log(`Seeding ${VANCOUVER_VENUES.length} Metro Vancouver venues...`);

    for (const venue of VANCOUVER_VENUES) {
        await prisma.venue.upsert({
            where: { name: venue.name },
            update: {
                address: venue.address,
                neighborhood: venue.neighborhood,
                latitude: venue.latitude,
                longitude: venue.longitude,
                surface: venue.surface,
            },
            create: venue,
        });
    }

    console.log("Done seeding Vancouver venues!");
}

main()
    .catch((e) => {
        console.error("Error seeding venues:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
        await pool.end();
    });