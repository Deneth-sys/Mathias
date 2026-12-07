# Mathias

A Discord counting bot with a little personality.

Mathias lets server members count together, one number at a time. Get the number wrong or take two turns in a row, and the count resets. There's also a leaderboard, milestones, stats, and a few roasts for those unfortunate moments.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![Discord.js](https://img.shields.io/badge/Discord.js-v14-5865F2?style=flat-square&logo=discord&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)

## Features

- **Counting system** — Members take turns sending the next number in a dedicated channel.
- **Streak tracking** — Wrong numbers and consecutive turns reset the count.
- **Leaderboards** — Keep track of the best counters and the people with the most fails.
- **Statistics** — View the current count, next number, high score, and other server statistics.
- **Milestones** — Special messages and reactions when the count reaches certain milestones.
- **Custom roasts** — Three levels of roast intensity: Mild, Savage, and Unhinged.
- **Persistent data** — Server settings, counts, and player statistics are stored in PostgreSQL.

## Commands

| Command | Description | Permission |
|:---|:---|:---|
| `/setchannel` | Choose the counting channel | Administrator |
| `/setcount` | Manually change the current count | Administrator |
| `/resetcount` | Reset the current count | Administrator |
| `/roastlevel` | Change the roast intensity | Administrator |
| `/leaderboard` | View the counting leaderboard | Everyone |
| `/stats` | View server counting statistics | Everyone |

## Tech Stack

- **Runtime:** Node.js
- **Discord API:** discord.js v14
- **Database:** Supabase PostgreSQL
- **Server:** Express.js
- **Other tools:** dotenv, pg, nodemon

## Project Structure

```text
Mathias/
│
├── src/
│   ├── commands/
│   │   ├── leaderboard.js
│   │   ├── resetcount.js
│   │   ├── roastlevel.js
│   │   ├── setchannel.js
│   │   ├── setcount.js
│   │   └── stats.js
│   │
│   ├── counting.js
│   ├── database.js
│   ├── deploy-commands.js
│   ├── index.js
│   ├── milestones.js
│   └── roasts.js
│
├── roasts.json
├── package.json
└── package-lock.json
```

## Getting Started

Want to run Mathias locally? Here's what you'll need.

### Requirements

- Node.js 18 or newer
- npm
- A Discord bot application
- A Supabase PostgreSQL database

### 1. Clone the repository

```bash
git clone https://github.com/Deneth-sys/Mathias.git

cd Mathias
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
DISCORD_TOKEN=your_discord_bot_token
CLIENT_ID=your_discord_application_id
DATABASE_URL=your_postgresql_connection_string
PORT=3000
```

Replace the placeholder values with your actual credentials.

**A few things to configure:**

- Create your bot through the [Discord Developer Portal](https://discord.com/developers/applications).
- Enable the **Message Content Intent** under the Bot settings.
- Invite the bot using the `bot` and `applications.commands` OAuth2 scopes.
- Give it permission to view channels, send messages, add reactions, and embed links.
- Get your PostgreSQL connection string from your Supabase project.

The database tables are created automatically when the bot starts.

### 4. Register slash commands

```bash
npm run deploy-commands
```

This registers the bot's slash commands with Discord.

### 5. Start the bot

```bash
npm start
```

For development:

```bash
npm run dev
```

## How It Works

1. An administrator selects a counting channel using `/setchannel`.
2. Members take turns sending numbers, starting from 1.
3. Mathias checks whether the number is correct and whether the same person is taking consecutive turns.
4. Correct counts update the server's progress and player statistics.
5. Mistakes reset the current count, record the failure, and trigger a roast.
6. Important milestones receive special announcements and reactions.

Counting progress and player statistics are stored in PostgreSQL, so the data remains available after the bot restarts.

## A Little About the Build

The project is split into separate modules for counting logic, database operations, and Discord commands.

Roast messages are kept in `roasts.json`, making them easy to edit without changing the main counting logic.

Building Mathias has been a good way to work with Discord's API, asynchronous JavaScript, event handling, and database integration.

---

**Built by [Deneth-sys](https://github.com/Deneth-sys)**

