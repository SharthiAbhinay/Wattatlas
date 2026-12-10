# WattAtlas, U.S. Electricity Explorer

An interactive map of electricity use across the United States. Zoom from the whole country into a state's counties and cities, see what drives a state's usage and where it is heading, track your own household's bills, and compare states and utility companies side by side.

Live site: https://wattatlas.vercel.app/

## Authors

Sharthi Abhinay
sharthiabhinay@gmail.com

Emily Huang
huang.emil@northeastern.edu

## Class

CS 5610 Web Development, Northeastern University.
Instructor: John Alexis Guerra Gomez.
Course page: https://johnguerra.co/classes/webDevelopment_online_fall_2026/

## Project Objective

Government agencies publish electricity data in separate tools built for specialists. WattAtlas puts it in one place for the general public: someone relocating can see how much electricity people use in each state, what it costs and who supplies it, and a homeowner can check whether their own bills are normal for their area.

- **US map:** color the states by use per person, total use or average price, with units on the legend. Click a state, or pick it from the list, to zoom into its counties. A table under the map ranks every state from highest to lowest.
- **State detail:** what drives a state's usage (homes, businesses and industry, the season it peaks, home usage and price compared with the US), how it has changed over ten years, a simple forecast for next year with an explanation of how it's made, and its cities. Links at the top jump to each section.
- **State comparisons:** save named comparisons of up to four states with your own notes, then edit or delete them.
- **My Household:** say where you live and which utility serves you, invite the people you live with, log bills for this month or earlier months (kWh used and amount paid), see the year's usage and cost month by month, and pick your utility's rate plan to see what electricity costs at each hour of the day.
- **Utility companies:** see the companies that supply each county, with their customers, average home usage and price per kWh.
- **Utility comparisons:** save named comparisons of up to four utility companies with your own notes, with their figures for any year of data and their trends side by side.
- **Accounts:** sign up and log in, so your household, bills and comparisons are saved to you.

## Screenshot

![WattAtlas zoomed into Texas, with counties colored by electricity use per person and the state's details beside the map](images/wattatlas-map.png)

A quick tour: the US map, zooming into Texas, and switching between use per person, total use and average price.

![Animated walkthrough of the WattAtlas map](images/wattatlas-demo.gif)

## Video Demo

Our narrated walkthrough: [watch on YouTube](https://youtu.be/_Sz-VpWop3s)

## Presentation Slides

Our project presentation: [view on Google Slides](https://docs.google.com/presentation/d/1LxUpPn6inBxBJ7W6HF0BIIWSzg2o4u3eKJDzCCmHYBw/edit?usp=sharing)

## Design Document

[design.pdf](design.pdf) covers the project description, user personas, user stories, work division, tech stack and design mockups.

## Usability Study

We tested WattAtlas with six people, three per team member. Each participant tried six tasks while thinking aloud and then rated each task. [usability-summary.pdf](usability-summary.pdf) summarizes the method, the participants (by number only), their ratings, what we observed and what we changed. The full reports and the session recordings were submitted to the course staff separately and aren't shared publicly, to protect our participants' privacy.

## What changed in Project 4

We ran a usability study with three participants per team member and changed the app based on what we saw, along with feedback from peer code reviews and the course's design and accessibility requirements.

**Usability fixes**

- **Ranked table under the map.** Participants struggled to find the state that uses the most electricity per person, so **View as table** now lists every state (or county) ranked from highest to lowest, and each state's name zooms in.
- **Clearer labels.** The legend shows units (kWh per person per year, GWh per year, cents per kWh), a state's rank says that 1st uses the most per person, and the chart of the season names the months.
- **Less scrolling.** Links at the top of a state's details jump to Drivers, Over the years, Forecast and Cities, and **How this forecast works** sits right under the forecast.
- **Easier sign-up.** A Show/Hide password button, live checks for the password's length and for matching passwords, specific error messages, and a hint that the username isn't an email address.
- **Saving keeps your results.** After you save a state comparison, it stays on screen with a "Saved" message, and the comparison name is clearly marked as required.
- **Legend in view** on shorter laptop screens.

**Household and utilities**

- **Shared households.** Invite the people you live with using a one-time code that expires after 24 hours; everyone in the household sees and edits the same bills.
- **Bills for earlier months.** Add a bill for any month from last January up to this month, not only the current one.
- **Rate plans.** Pick your utility's residential rate plan from the OpenEI Utility Rate Database and see the price per kWh for each hour of the day this month.
- **Utility comparisons by year.** Choose which year of EIA data to compare.

**Accessibility**

- The map, every trend chart and the monthly bars have a **View as table** version, so every value can be read with a keyboard or a screen reader.
- When you move to another page, keyboard focus moves to the new page's content.

**Design**

- A new type pairing across the whole app: Playfair Display for headings and DM Sans for text.
- The state meter's shading now comes from the color palette instead of a hard-coded color.
- The household and utility pages now use the shared color palette and the same approve, cancel and delete buttons as the rest of the app (see [Color Palette](#color-palette)).

**Code quality and security (from peer reviews)**

- The household data migration drops the old index before converting households, which avoids duplicate-key errors. It now runs once, with `npm run migrate:households`, instead of on every server start, and it ignores only "index not found" errors.
- One bcrypt cost, set in `server/config/passwords.js`, is used for both password hashes and the login timing guard.
- Formatting an invalid date no longer throws an error.

## Design

**Color:** a cool grey-blue background with deep slate text. Amber, like a light bulb filament, marks the selected state and keyboard focus. Usage maps use a yellow-to-brown scale and prices a purple-blue one, both from ColorBrewer, and chart lines use the Okabe-Ito colors so they stay distinct for color-blind readers.
**Type:** Playfair Display for page and section titles, paired with DM Sans for body text, labels and figures. The high-contrast serif against the clean geometric sans gives clear typographic contrast: the titles read like an editorial data story, while DM Sans stays easy to read at small sizes in tables, charts and forms.
**Signature detail:** a state's use per person is shown on dark digit wheels, like an electric meter.
**Accessibility:** every action is a real button or link, every input has a label, messages use `role="alert"`, each page has one main heading, and a state picker beside the map does everything clicking the map does. The map and every chart have a table version, focus moves to the new page's content when you change pages, and form hints update live for screen readers.

## Color Palette

We kept the color palette from Project 3 and spent Project 4 making every page use it. We kept it for these reasons:

- **The colors carry the app's meaning.** Amber, like a light bulb's filament, marks what is selected and where keyboard focus is, so it always means "this one". Usage maps run from light yellow to dark brown, a warm scale where darker means more electricity, and prices use a separate purple-to-blue scale, so a price map can't be mistaken for a usage map. Slate ink on a cool grey-blue background keeps text calm and readable next to the colorful maps.
- **The usability study pointed elsewhere.** Participants described the interface as clean and visually appealing, and one praised how understandable the colors were. The color problems they did hit, telling apart two dark states and not knowing the units, came from missing labels rather than the palette, so we fixed them with a ranked table and units on the legend. Adding more hues to the map would have made it harder to read: a scale that shows order has to stay in one family of colors, from light to dark.
- **It already meets accessibility standards.** Every text color passes WCAG AA contrast on its background (4.5:1 needed): body text 12.9:1, secondary text 5.8:1, links 7.4:1, errors 6.6:1, confirmations 6.3:1 and button text 14.7:1. The focus ring reaches 3.5:1 (3:1 needed). The ColorBrewer map scales and the Okabe-Ito chart colors are designed to stay distinguishable for color-blind readers, and amber is never used for text, where its contrast would be too low.
- **Changing it would have cost more than it gained.** New colors would have meant re-checking contrast and color-blind safety everywhere and redrawing every legend, for a problem no user reported.

What we changed instead, for the rubric's consistent palette and consistent approve and cancel colors:

- The household and utility pages replaced about 45 hard-coded colors with the shared palette variables in `index.css`, so highlights such as this month's bill and your own utility now use the same amber as the rest of the app.
- Every page uses the same three buttons: **filled ink** to approve (Save, Add, Create, Join), **outlined** to cancel or for neutral actions (Cancel, Edit, Copy), and **red text** to delete.
- The state meter's shading comes from the palette instead of a hard-coded color, and no page hides the amber keyboard focus ring.

## Tech Stack

| Layer      | Technologies                                                                    |
| ---------- | ------------------------------------------------------------------------------- |
| Frontend   | React 18 with Hooks, built with Vite; React Router; PropTypes                   |
| Charts     | D3, topojson-client, us-atlas                                                   |
| Backend    | Node.js, Express                                                                |
| Database   | MongoDB Atlas with the native driver (no Mongoose)                              |
| Auth       | Passport (local strategy), express-session, connect-mongo, bcrypt               |
| Data       | EIA Open Data API, NREL City and County Energy Profiles, EIA-861 utility survey |
| Tooling    | ESLint, Prettier                                                                |
| Deployment | Vercel                                                                          |

## Data

| Collection           | What it holds                                                         | Source                                          |
| -------------------- | --------------------------------------------------------------------- | ----------------------------------------------- |
| `stateSales`         | About 33,000 monthly records: 50 states and DC, 5 sectors, 2016 on    | EIA retail sales of electricity (Open Data API) |
| `places`             | 23,460 cities and 3,142 counties with modeled yearly use (2016)       | NREL City and County Energy Profiles            |
| `utilities`          | One document per electric utility: name, type and states served       | EIA-861                                         |
| `utilityStats`       | Customers, sales, revenue, average use and price per utility and year | EIA-861                                         |
| `utilityTerritories` | Which utilities serve which county, per year                          | EIA-861                                         |
| `users`              | Accounts: username and bcrypt password hash                           | Created by users                                |
| `comparisons`        | Saved state comparisons: name, up to four states, notes               | Created by users                                |
| `utilityComparisons` | Saved utility comparisons: name, up to four utilities, notes          | Created by users                                |
| `households`         | Each household's place, utility, rate plan and members                | Created by users                                |
| `householdInvites`   | One-time codes for joining a household, deleted after 24 hours        | Created by users                                |
| `bills`              | One bill per household per month: kWh used and amount paid            | Created by users                                |

City and county figures are model estimates, and the app labels them that way. Use per person divides EIA sales by 2020 Census population.

## Project Structure

```
.
├── server/
│   ├── index.js             # Starts the server
│   ├── app.js               # Express app: sessions, Passport, API routes, built frontend
│   ├── config/              # MongoDB connection, session store, Passport, indexes, bcrypt cost
│   ├── middleware/          # requireAuth
│   ├── models/              # One file per collection
│   ├── routes/              # Auth, states, places, comparisons, household, bills, utilities
│   ├── lib/                 # State list, input checks, CSV parser, state figures, forecast, rate plans
│   └── scripts/             # npm run seed:states, seed:places, seed:utilities and migrate:households
├── frontend/
│   ├── package.json         # Frontend dependencies
│   ├── vite.config.js       # Dev server forwards /api to Express
│   ├── index.html
│   └── src/
│       ├── App.jsx          # Routes, login state and the map page layout
│       ├── components/      # One folder per component, each with its own CSS
│       └── lib/             # fetch helpers, the useApiData hook, formatting
├── api/
│   └── index.js             # Entry point Vercel runs for every /api request
├── data/raw/                # Downloaded source CSV files (not committed)
├── images/                  # Screenshot shown in this README
├── design.pdf               # Personas, user stories and mockups
├── package.json             # Backend dependencies, scripts and Prettier settings
├── vercel.json              # Vercel build, output folder and routing
├── eslint.config.js         # ESLint config
├── LICENSE
└── README.md
```

## How the forecast works

For each calendar month, the forecast fits a straight line through that month's usage across the past years (all Januaries, all Februaries and so on) and extends it to next year. That keeps the state's seasonal shape while following its long-term direction. The shaded range is the standard least-squares prediction interval. It's a simple trend, not an official EIA forecast. In the app, **How this forecast works** under each forecast gives the same explanation, with the months of data it uses.

## Using WattAtlas

1. On the map, choose what to color the states by: use per person, total use or average price. Hover over a state to see its figure; the legend shows the units. Under the map, **View as table** lists every state ranked from highest to lowest, and clicking a name zooms in.
2. Click a state, or choose it under "Zoom to a state". The map zooms into its counties, and the panel on the right explains what drives its usage, shows ten years of history, forecasts next year and lists its cities. Links at the top of the panel jump to each section, and every chart has a **View as table**.
3. Create an account (top right) to save your own data. **Show** reveals your password as you type, and the form tells you as soon as the two passwords match.
4. Under **My Household**, pick your state, county and utility, then add each month's bill (this month or an earlier one), and edit or delete it later. Create an invite code to let someone you live with join your household, and pick your rate plan to see the price at each hour of the day. The charts show the year's usage and cost, and the list shows the utilities serving your county.
5. Under **My Comparisons**, compare up to four states or up to four utility companies, add notes, and come back to edit or delete them. After you save, the comparison stays on screen so you can keep working. You can also start a state comparison from any state on the map.

## Instructions to Build

Requires Node.js 20.19 or newer and a MongoDB Atlas database.

### 1. Clone and install

```
git clone https://github.com/SharthiAbhinay/Wattatlas.git
cd Wattatlas
npm install
npm --prefix frontend install
```

### 2. Create a `.env` file

Copy `.env.example` to `.env` and fill in your own values. `.env` is listed in `.gitignore`, so it never reaches GitHub.

```
MONGODB_URI=<your MongoDB Atlas connection string>
DB_NAME=wattatlas
SESSION_SECRET=<a long random string>
EIA_API_KEY=<free key from https://www.eia.gov/opendata/register.php>
OPENEI_API_KEY=<free key from https://openei.org/services/api/signup/>
PORT=3000
NODE_ENV=development
```

Set `NODE_ENV=production` on the deployed server so login cookies are secure. `EIA_API_KEY` is only needed to load the state data. `OPENEI_API_KEY` is needed for household rate plans; without it the rest of the app works and the rate-plan section says it isn't set up.

### 3. Load the data

Run these in order. The utility data is matched to the counties, so the counties must be loaded first.

**States (EIA API).** Downloads about ten years of monthly sales for every state and sector:

```
npm run seed:states
```

**Cities and counties (NREL).** Download the corrected workbook from https://data.openei.org/submissions/149. From its City and County sheets, save two CSV files in `data/raw/` with these columns: `fips` (city_id or county_id), `state_abbr`, `city_name` or `county_name`, `population`, `residential_electricity_mwh`, `commercial_electricity_mwh` (the local calibration column), `industrial_electricity_mwh` and `year` (2016). Then:

```
npm run seed:places -- --type city --file data/raw/cities.csv
npm run seed:places -- --type county --file data/raw/counties.csv
```

**Utilities (EIA-861).** From https://www.eia.gov/electricity/data/eia861/, save the Utility Data, Sales to Ultimate Customers and Service Territory files for a year as CSV in `data/raw/utilities/<year>/`, named `Utility_Data_<year>.csv`, `Sales_Ult_Cust_<year>.csv` and `Service_Territory_<year>.csv`. Then load each year (we loaded 2020 to 2025):

```
npm run seed:utilities -- --year 2024
```

**Upgrading an older database?** If yours was created before households could have several members, run this once to convert old households and bills. It is safe to run again:

```
npm run migrate:households
```

### 4. Start the app

In two terminals:

```
npm run dev
npm run dev:client
```

Then open http://localhost:5173.

To run it the way it runs when deployed, build the frontend and let Express serve it:

```
npm run build
npm start
```

Then open http://localhost:3000.

### 5. Lint and format

```
npm run lint
npm run format
```

## Deploying to Vercel

1. Push the repository to GitHub and import it in Vercel (**Add New > Project**). Leave the Root Directory as `./` and set the Framework Preset to **Other**. `vercel.json` already sets the install command, the build command and the output folder, so leave those settings as they are.
2. In the project's **Settings > Environment Variables**, add `MONGODB_URI`, `DB_NAME`, `SESSION_SECRET`, `OPENEI_API_KEY` and `NODE_ENV` set to `production`. Tick both **Production** and **Preview**, so preview deployments of other branches work too.
3. In MongoDB Atlas, under **Network Access**, allow access from anywhere (`0.0.0.0/0`), because Vercel's servers don't have fixed IP addresses.
4. Load the data from your own computer with the seed scripts above. They write straight to Atlas and create the database indexes, so the deployed app needs no extra setup.

Vercel builds the React app and serves it from its CDN. `api/index.js` runs the Express app as a Vercel Function for every `/api` request, and any other path returns `index.html`, so links like `/household` still work after a refresh.

## Security

- **No secrets in the repository.** The MongoDB connection string, the session secret and the EIA and OpenEI API keys exist only in `.env` on each developer's computer and in Vercel's environment variables. `.env` is in `.gitignore`, and `.env.example` lists the variable names with no values.
- **No built-in fallbacks.** The server refuses to start without `MONGODB_URI` and `SESSION_SECRET` rather than falling back to a default value.
- **No demo accounts.** Neither this README nor any script contains a username or password; every account is created on the sign-up page.
- **Passwords** are hashed with bcrypt (12 rounds, set once in `server/config/passwords.js`) and never sent back to the browser.
- **Login gives nothing away.** A wrong username and a wrong password get the same message and take the same time to reject, because the check for an unknown username uses the same bcrypt cost.
- **Sessions** are stored in MongoDB, and the session cookie is HTTP-only, SameSite=Lax and, in production, Secure.
- **Invite codes** are random, can be used only once and expire after 24 hours.
- **Private data stays private.** Comparisons, households and bills are always looked up together with the logged-in user, so nobody can read or change another user's data.
- **Database access.** The app connects as an Atlas database user that only needs read and write access to the `wattatlas` database, with a long random password.

## GenAI Usage

### Sharthi Abhinay

Tool: Claude by Anthropic (claude.ai), model Claude Opus 5.5

Prompts used:

- "This is the rubric. Focus on the code-related items, correct the code and its structure to match, and follow the proposal only: don't add extras, and remove any that were added." (with the rubric attached)
- "Check for bugs, and make sure every function connects to the next without errors."
- "Add a "View as table" under the US map that ranks every state (or county) from highest to lowest, with a Rank column, where clicking a name zooms in."
- "Complete the README file after going through the code files"
- "Drop the old userId_1 index before converting households in the migration, and ignore only "index not found" errors."
- "Give a Usability summary report by combining both reports and remove the Video Links from the reports."

### Emily Huang

Tool: Claude by Antropic, model Opus 5.5

- "Are utility price plans publically available? What are the steps I would take to include price plans and peak hours in a code project? No code."
- "Which html tags or css are useful for making an editable input field, similar to a Google Doc naming field?"
- "What error handling and data validation are required for a one-time passcode? This passcode will be generated by one user and used by another user in a window of time. No code."

## Sources and References

- EIA Open Data API, electricity retail sales: https://www.eia.gov/opendata/
- EIA-861 annual electric power industry report: https://www.eia.gov/electricity/data/eia861/
- NREL City and County Energy Profiles: https://data.openei.org/submissions/149
- OpenEI Utility Rate Database: https://openei.org/wiki/Utility_Rate_Database
- us-atlas: https://github.com/topojson/us-atlas
- D3: https://d3js.org
- React: https://react.dev
- React Router: https://reactrouter.com
- Vite: https://vite.dev
- Passport: https://www.passportjs.org
- MongoDB Node.js driver documentation: https://www.mongodb.com/docs/drivers/node/current/
- Express on Vercel: https://vercel.com/docs/frameworks/backend/express
- ColorBrewer: https://colorbrewer2.org

## License

MIT License. See the LICENSE file for details.
