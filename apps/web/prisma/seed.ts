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
    name: "Kitsilano Beach",
    address: "1499 Arbutus St, Vancouver, BC",
    neighborhood: "Kitsilano",
    latitude: 49.2747,
    longitude: -123.1538,
    surface: "beach",
  },
  {
    name: "Spanish Banks Beach",
    address: "4801 NW Marine Dr, Vancouver, BC",
    neighborhood: "West Point Grey",
    latitude: 49.2768,
    longitude: -123.2171,
    surface: "beach",
  },
  {
    name: "Jericho Beach",
    address: "3941 Point Grey Rd, Vancouver, BC",
    neighborhood: "West Point Grey",
    latitude: 49.2725,
    longitude: -123.1969,
    surface: "beach",
  },
  {
    name: "UBC War Memorial Gym",
    address: "6081 University Blvd, Vancouver, BC",
    neighborhood: "UBC",
    latitude: 49.2669,
    longitude: -123.2496,
    surface: "indoor",
  },
  {
    name: "UBC Student Recreation Centre",
    address: "6000 Student Union Blvd, Vancouver, BC",
    neighborhood: "UBC",
    latitude: 49.2683,
    longitude: -123.2492,
    surface: "indoor",
  },
  {
    name: "Richmond Olympic Oval",
    address: "6111 River Rd, Richmond, BC",
    neighborhood: "Richmond",
    latitude: 49.1748,
    longitude: -123.1516,
    surface: "indoor",
  },
  {
    name: "Bonsor Recreation Complex",
    address: "6550 Bonsor Ave, Burnaby, BC",
    neighborhood: "Metrotown",
    latitude: 49.2244,
    longitude: -122.9932,
    surface: "indoor",
  },
  {
    name: "Creekside Community Recreation Centre",
    address: "1 Athletes Way, Vancouver, BC",
    neighborhood: "Olympic Village",
    latitude: 49.2718,
    longitude: -123.1045,
    surface: "indoor",
  },
  {
    name: "Pinetree Community Centre",
    address: "1260 Pinetree Way, Coquitlam, BC",
    neighborhood: "Coquitlam",
    latitude: 49.2869,
    longitude: -122.7931,
    surface: "indoor",
  },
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
    name: "Trout Lake Community Centre",
    address: "3360 Victoria Dr, Vancouver, BC",
    neighborhood: "Grandview-Woodland",
    latitude: 49.2554,
    longitude: -123.0655,
    surface: "indoor",
  },
  {
    name: "Hillcrest Centre",
    address: "4575 Clancy Loranger Way, Vancouver, BC",
    neighborhood: "Riley Park",
    latitude: 49.2439,
    longitude: -123.1086,
    surface: "indoor",
  },
  {
    name: "Mount Pleasant Community Centre",
    address: "1 Kingsway, Vancouver, BC",
    neighborhood: "Mount Pleasant",
    latitude: 49.2647,
    longitude: -123.1003,
    surface: "indoor",
  },
  {
    name: "Edmonds Community Centre",
    address: "7433 Edmonds St, Burnaby, BC",
    neighborhood: "Edmonds",
    latitude: 49.2193,
    longitude: -122.9482,
    surface: "indoor",
  },
  {
    name: "Christine Sinclair Community Centre",
    address: "3713 Kensington Ave, Burnaby, BC",
    neighborhood: "Burnaby Lake",
    latitude: 49.2506,
    longitude: -122.9636,
    surface: "indoor",
  },
  {
    name: "Sunset Community Centre",
    address: "6810 Main St, Vancouver, BC",
    neighborhood: "Sunset",
    latitude: 49.2232,
    longitude: -123.1011,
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
