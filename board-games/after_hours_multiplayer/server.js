'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT || 3000);
const rooms = new Map();
const assets = path.join(__dirname, 'public');
const MAX_ROOM_AGE = 24 * 60 * 60 * 1000;

const TYPES = ['TRUTH', 'DARE', 'DRINK', 'CHALLENGE'];

const card = (type, prompt) => ({
    id: crypto.randomUUID(),
    type,
    prompt
});

// ==========================================
// 1. CARD DATABASE — 200 CARDS
// ==========================================

const truthCards = `
What is the boldest romantic move you have ever made?
What is a green flag that immediately attracts you?
Have you ever flirted just to get something for free?
What is your most awkward first-date memory?
Would you rather make the first move or be pursued?
Who here gives the best dating advice?
Is kissing on the first date overrated?
Can exes genuinely become close friends?
Is chemistry more important than compatibility?
Can a vacation romance become a serious relationship?
Who here gives the strongest main-character energy?
Name one little thing that makes you smile.
Share your biggest goal for the next year.
What recent movie or song made you emotional?
What is your love language?
Describe your perfect date in three words.
Share a random fact about yourself.
What is something you are looking forward to?
What is the worst advice you have ever given a friend?
What is a friendship red flag to you?
What is your weirdest irrational fear?
What is a fashion choice you immediately regretted?
What is your most useless talent?
What is the funniest thing you believed as a child?
What is the weirdest compliment you have received?
What is your worst cooking disaster?
What is a small purchase you definitely did not need?
What is the most awkward misunderstanding you remember?
What song would soundtrack your life right now?
What would be the title of your autobiography?
What fictional character are you most like?
What is your most ridiculous excuse for being late?
What food could you eat every day?
What would your dream side business sell?
What is your funniest school memory?
What is a compliment you still remember?
What is the strangest dream you remember?
What is one skill you wish you could download into your brain?
What is your favorite inside joke with this group?
If you had a warning label, what would it say?
What is something you were terrible at but improved?
What is your most chaotic shopping story?
Which fictional universe would you want to visit?
What is the funniest nickname you have ever had?
What is your secret to cheering yourself up?
What would your friends say is your signature phrase?
What is one thing you appreciate about this group?
`.trim().split('\n');


const dareCards = `
Show your signature dance move for ten seconds.
Give a dramatic ten-second red-carpet walk.
Invent a romantic poem about a household object.
Act like an angry cat for ten seconds.
Give a sincere compliment to someone in the group.
Give an inspirational speech about a potato.
Pretend to be a celebrity at a press conference.
Sell a pen as if it were worth ten thousand dollars.
Perform a dramatic breakup with an empty chair.
Speak like a robot until your next turn.
Sing the alphabet like a stadium performer.
Explain instant noodles like a famous chef.
Invent a short friendly rap for a willing player.
Report on this party as if it were breaking news.
Perform an air-guitar solo.
Speak only in questions until your next turn.
Invent a superhero name and demonstrate your superpower.
Give a campaign speech to become president of the group.
Propose marriage to a household object.
Give a weather forecast for your current mood.
Recreate a movie scene with animal noises.
Narrate your own movements like a nature documentary.
Invent a conspiracy theory about missing socks.
Give an award acceptance speech for doing nothing.
Introduce yourself as a character in a fantasy game.
Pretend your hand is an angry talk-show guest.
Describe a spoon as if it were alien technology.
Mime a scene from an imaginary action movie.
Invent a commercial for the snack nearest you.
Perform a victory celebration for finding your keys.
Give a serious apology to a pillow.
Pretend to open the world's most disappointing gift.
Make three different sound effects for a spaceship.
Explain why pigeons deserve a university degree.
Create a new handshake with a willing teammate.
Invent a fictional restaurant and pitch its signature dish.
Mime getting ready for an extremely important interview.
Read an imaginary bedtime story about a lonely pizza.
Give your best evil-genius laugh.
Demonstrate how a very fancy person eats popcorn.
Act out an emotional reunion with an imaginary pet.
Tell a five-second story with an outrageous plot twist.
Invent a catchy slogan for the group.
Say an ordinary sentence in three dramatic moods.
Pretend to be a museum guide describing your shoe.
Give an imaginary cooking-show introduction.
Draw a cat in the air and let everyone guess its pose.
Perform a miniature opera about losing Wi-Fi.
Describe the room as if you are on a spaceship.
Create a ridiculous team cheer with a willing teammate.
`.trim().split('\n');


const drinkCards = `
Anyone wearing black may take a sip.
Anyone wearing glasses may take a sip.
Anyone wearing sneakers may take a sip.
Anyone whose phone battery is below 50% may take a sip.
Anyone who has celebrated a birthday this month may take a sip.
Anyone who has forgotten a friend's name may take a sip.
Anyone who has rehearsed an argument in the shower may take a sip.
Anyone who has Googled their own name may take a sip.
Anyone who has pretended to understand a joke may take a sip.
Anyone who has ordered takeout while already having food may take a sip.
Anyone who has said they were on the way while still at home may take a sip.
Anyone who has accidentally sent a screenshot to its subject may take a sip.
Anyone who has used AI to write a flirty message may take a sip.
Anyone who has canceled plans to stay home may take a sip.
Anyone who has walked into a room and forgotten why may take a sip.
Anyone who has fallen asleep during a movie may take a sip.
Anyone who has missed a turn while following GPS may take a sip.
Anyone who has worn a shirt inside out unintentionally may take a sip.
Anyone who has bought something just because it was on sale may take a sip.
Anyone who has laughed so hard they cried may take a sip.
Anyone who has more than ten open browser tabs may take a sip.
Anyone who has a group chat permanently muted may take a sip.
Anyone who has eaten breakfast food for dinner may take a sip.
Anyone who has given a pet a ridiculous nickname may take a sip.
Anyone who has forgotten where they parked may take a sip.
Anyone who has forgotten their own password today may take a sip.
Anyone who has sung along with incorrect lyrics may take a sip.
Anyone who has accidentally waved back at a stranger may take a sip.
Anyone who has worn mismatched socks today may take a sip.
Anyone who has a collection of unused shopping bags may take a sip.
Anyone who has taken a picture of their food this week may take a sip.
Anyone who has watched the same movie more than five times may take a sip.
Anyone who has spent too long choosing a show may take a sip.
Anyone who has snoozed an alarm three times may take a sip.
Anyone who has talked to themselves in public may take a sip.
Anyone who has made an embarrassing typo in a group chat may take a sip.
Anyone who has forgotten an important item's location may take a sip.
Anyone who has purchased an item they already owned may take a sip.
Anyone who has won a game by sheer luck may take a sip.
Anyone who has blamed a board game's rules for losing may take a sip.
Vote: Who would most likely become an internet meme?
Vote: Who would most likely argue with GPS?
Vote: Who would most likely become a famous chef?
Vote: Who would most likely make friends with an alien?
Vote: Who would most likely win a comedy contest?
Vote: Who would most likely forget their own party theme?
Vote: Who would most likely invent a bizarre new holiday?
Vote: Who would most likely turn a minor inconvenience into a dramatic story?
Raise a toast to the person who organized tonight.
Invite everyone to take a water break.
`.trim().split('\n').map(prompt => {
    if (prompt.startsWith('Vote:')) {
        return prompt +
            ' The chosen player may take a sip of any beverage, take a point, or pass.';
    }

    if (prompt.includes('may take a sip')) {
        return prompt +
            ' Any beverage is fine, or take a point or pass instead.';
    }

    return prompt;
});


const challengeCards = `
Everyone freezes for ten seconds. First to move loses.
Challenge a willing player to a ten-second staring contest. First to blink loses.
Name three fictional villains in five seconds or lose.
Take turns naming countries. First to repeat or hesitate for five seconds loses.
Take turns naming car brands. First to repeat or hesitate for five seconds loses.
Take turns making animal sounds. First to repeat or hesitate loses.
Choose a forbidden word for this round. First to say it loses.
Speak only in questions until the next card. First to forget loses.
Challenge a willing player to rock-paper-scissors, best of three.
Choose a willing opponent. Each has ten seconds to make the other laugh. First to laugh loses.
Everyone keeps a straight face for fifteen seconds. First to smile loses.
Choose a category and take turns naming items. First to repeat or hesitate loses.
Each player adds a word to a growing sentence. First to forget a word loses.
Take turns saying words that rhyme with night. First to get stuck loses.
Count upward, replacing multiples of seven with BOOM. First mistake loses.
Take turns naming movie titles. First repetition loses.
Name five fruits in ten seconds or lose.
Name five cities in ten seconds or lose.
Name four things you might find at a beach in five seconds or lose.
Name three foods that start with P in five seconds or lose.
Take turns naming fictional characters. First repetition loses.
Take turns naming songs with a person's name in the title. First repetition loses.
Tell a story one word per player. First to stall for five seconds loses.
Name three things that are usually cold in five seconds or lose.
Take turns naming things you could put in a suitcase. First to repeat loses.
Choose a willing opponent and battle with silly faces. First to laugh loses.
Draw a simple object on paper in ten seconds. If nobody guesses it, you lose.
Mime an everyday activity. If nobody guesses in twenty seconds, you lose.
Choose a letter. Name five words starting with it in ten seconds or lose.
Name three animals with four legs in five seconds or lose.
Name three things smaller than a coin in five seconds or lose.
Take turns naming kitchen utensils. First to repeat loses.
Take turns naming things that are round. First to hesitate loses.
Take turns naming jobs. First repetition loses.
Take turns naming hobbies. First repetition loses.
Take turns naming cartoon characters. First repetition loses.
Take turns naming breakfast foods. First hesitation loses.
Take turns naming things you might find in a hotel. First repetition loses.
Take turns naming sports. First repetition loses.
Take turns naming instruments. First repetition loses.
Say red leather, yellow leather three times. If you stumble, you lose.
Say toy boat five times quickly. If you stumble, you lose.
Everyone points to the ceiling when you say GO. Last to react loses.
Everyone silently chooses a number from one to five, then reveals it. Players with the least common choice lose. A complete tie means no loser.
Choose a willing opponent. Both name a color simultaneously. Repeat until matching within five tries, or both lose.
Name five objects in the room in five seconds or lose.
Take turns naming things that have wheels. First to repeat loses.
Name three things that make noise in five seconds or lose.
Take turns naming words ending in ing. First repetition loses.
Choose a willing opponent. Invent the funniest fictional movie title. The group votes for the winner.
`.trim().split('\n').map(prompt =>
    prompt + ' The loser may choose a penalty point, a sip of any beverage, or pass.'
);


// Combine all four categories
const baseCards = [
    ...truthCards.map(prompt => card('TRUTH', prompt)),
    ...dareCards.map(prompt => card('DARE', prompt)),
    ...drinkCards.map(prompt => card('DRINK', prompt)),
    ...challengeCards.map(prompt => card('CHALLENGE', prompt))
];


// ==========================================
// 2. SHUFFLE AND GENERATE ROOM CODES
// ==========================================

const shuffle = items => {
    const arr = [...items];

    for (let i = arr.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }

    return arr;
};

const newToken = () =>
    crypto.randomBytes(24).toString('hex');

const codeGen = () =>
    crypto.randomBytes(4)
        .toString('hex')
        .slice(0, 6)
        .toUpperCase();


// ==========================================
// 3. CREATE AND MANAGE ROOMS
// ==========================================

function makeRoom(name) {
    let code;

    do {
        code = codeGen();
    } while (rooms.has(code));

    const token = newToken();

    const r = {
        code,
        host: token,
        players: [
            {
                token,
                name,
                connected: false
            }
        ],
        started: false,
        deck: [],
        index: 0,
        revealed: false,
        extras: [],
        clients: new Map(),
        created: Date.now()
    };

    rooms.set(code, r);

    return { r, token };
}

function err(status, message) {
    const e = new Error(message);
    e.status = status;
    throw e;
}

function requireRoom(code) {
    const r = rooms.get(
        String(code || '').trim().toUpperCase()
    );

    if (!r) {
        err(404, 'Room not found. Check the code.');
    }

    return r;
}

function authenticate(body) {
    const r = requireRoom(body.room);

    const p = r.players.find(
        player => player.token === body.token
    );

    if (!p) {
        err(403, 'Session not recognized. Rejoin using the invite link.');
    }

    return { r, p };
}

function hostOnly(r, p) {
    if (p.token !== r.host) {
        err(403, 'Only the room host can do this.');
    }
}


// ==========================================
// 4. PUBLIC GAME STATE
// ==========================================

function lobbyPublic(r) {
    const hasCurrentCard =
        r.started && r.index < r.deck.length;

    return {
        room: r.code,
        started: r.started,
        hostPresent: r.players.some(
            p => p.token === r.host
        ),

        players: r.players.map((p, i) => ({
            name: p.name,
            order: i + 1,
            online: p.connected
        })),

        custom: r.extras.map(x => ({ ...x })),

        currentIndex: r.index,
        total: r.deck.length,
        revealed: r.revealed,

        turnName: r.started
            ? r.players[r.index % r.players.length]?.name
            : null,

        currentCard: hasCurrentCard
            ? {
                type: r.deck[r.index].type,

                ...(r.revealed
                    ? { prompt: r.deck[r.index].prompt }
                    : {})
            }
            : null
    };
}


// ==========================================
// 5. REAL-TIME MULTIPLAYER UPDATES
// ==========================================

function send(res, data, event = 'state') {
    res.write(
        `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
    );
}

function notify(r) {
    for (const [res, token] of r.clients) {
        try {
            send(res, {
                ...lobbyPublic(r),

                you: r.players.find(
                    p => p.token === token
                )?.name,

                isHost: token === r.host,

                yourTurn:
                    r.started &&
                    r.index < r.deck.length &&
                    r.players[
                        r.index % r.players.length
                    ]?.token === token
            });

        } catch {
            r.clients.delete(res);
        }
    }
}


// ==========================================
// 6. HTTP AND INPUT HELPERS
// ==========================================

const json = (res, status, value) => {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });

    res.end(JSON.stringify(value));
};

function getBody(req) {
    return new Promise((resolve, reject) => {
        let s = '';

        req.on('data', x => {
            s += x;

            if (s.length > 25000) {
                reject(
                    Object.assign(
                        new Error('Request too large'),
                        { status: 413 }
                    )
                );

                req.destroy();
            }
        });

        req.on('end', () => {
            try {
                resolve(JSON.parse(s || '{}'));

            } catch {
                reject(
                    Object.assign(
                        new Error('Invalid JSON'),
                        { status: 400 }
                    )
                );
            }
        });

        req.on('error', reject);
    });
}

function cleanName(x) {
    const n = String(x || '')
        .trim()
        .replace(/\s+/g, ' ');

    if (!n || n.length > 30) {
        err(400, 'Enter a name (1–30 characters).');
    }

    return n;
}


// ==========================================
// 7. GAME API
// ==========================================

async function api(req, res, url) {
    const body = await getBody(req);

    let r, p;

    switch (url.pathname) {

        // CREATE ROOM
        case '/api/create': {
            const name = cleanName(body.name);

            ({ r } = makeRoom(name));

            return json(res, 200, {
                room: r.code,
                token: r.host
            });
        }


        // JOIN ROOM
        case '/api/join': {
            r = requireRoom(body.room);

            if (r.started) {
                err(409, 'This round has started. Join the next room instead.');
            }

            const name = cleanName(body.name);

            if (r.players.length >= 20) {
                err(409, 'Room is full (20 players).');
            }

            if (
                r.players.some(
                    x => x.name.toLowerCase() === name.toLowerCase()
                )
            ) {
                err(409, 'That name is already taken.');
            }

            const token = newToken();

            r.players.push({
                token,
                name,
                connected: false
            });

            notify(r);

            return json(res, 200, {
                room: r.code,
                token
            });
        }


        // START GAME
        case '/api/start': {
            ({ r, p } = authenticate(body));

            hostOnly(r, p);

            if (r.started) {
                err(409, 'Game already started.');
            }

            if (r.players.length < 2) {
                err(409, 'Invite at least one other player first.');
            }

            // All cards are shuffled together.
            r.deck = shuffle([
                ...baseCards,
                ...r.extras
            ]);

            r.index = 0;
            r.revealed = false;
            r.started = true;

            notify(r);

            return json(res, 200, { ok: true });
        }


        // REVEAL CURRENT CARD
        case '/api/reveal': {
            ({ r, p } = authenticate(body));

            if (!r.started || r.index >= r.deck.length) {
                err(409, 'No current card.');
            }

            const activePlayer =
                r.players[r.index % r.players.length];

            if (activePlayer.token !== p.token) {
                err(403, 'Only the current player can reveal.');
            }

            r.revealed = true;

            notify(r);

            return json(res, 200, { ok: true });
        }


        // NEXT PLAYER AND NEXT CARD
        case '/api/next': {
            ({ r, p } = authenticate(body));

            if (!r.started || r.index >= r.deck.length) {
                err(409, 'Round is finished.');
            }

            const active =
                r.players[r.index % r.players.length].token;

            if (p.token !== active && p.token !== r.host) {
                err(403, 'Only the current player or host can advance.');
            }

            if (!r.revealed && p.token !== r.host) {
                err(409, 'Reveal before advancing, or ask the host to skip.');
            }

            r.index += 1;
            r.revealed = false;

            notify(r);

            return json(res, 200, { ok: true });
        }


        // ADD CUSTOM CARD
        case '/api/custom-add': {
            ({ r, p } = authenticate(body));

            hostOnly(r, p);

            if (r.started) {
                err(409, 'Customize between games.');
            }

            if (r.extras.length >= 100) {
                err(400, '100 custom cards max.');
            }

            const prompt = String(
                body.prompt || ''
            ).trim();

            if (
                prompt.length < 3 ||
                prompt.length > 350
            ) {
                err(400, 'Card text must be 3–350 characters.');
            }

            const type = String(
                body.type || ''
            ).toUpperCase();

            if (!TYPES.includes(type)) {
                err(400, 'Invalid card category.');
            }

            r.extras.push(card(type, prompt));

            notify(r);

            return json(res, 200, { ok: true });
        }


        // DELETE CUSTOM CARD
        case '/api/custom-delete': {
            ({ r, p } = authenticate(body));

            hostOnly(r, p);

            if (r.started) {
                err(409, 'Customize between games.');
            }

            r.extras = r.extras.filter(
                x => x.id !== body.id
            );

            notify(r);

            return json(res, 200, { ok: true });
        }


        // REMATCH
        case '/api/rematch': {
            ({ r, p } = authenticate(body));

            hostOnly(r, p);

            if (!r.started) {
                err(409, 'Game has not started.');
            }

            r.started = false;
            r.deck = [];
            r.index = 0;
            r.revealed = false;

            notify(r);

            return json(res, 200, { ok: true });
        }


        default:
            err(404, 'Endpoint not found.');
    }
}


// ==========================================
// 8. WEB SERVER
// ==========================================

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.svg': 'image/svg+xml'
};

const server = http.createServer(async (req, res) => {

    let url;

    try {
        url = new URL(req.url, 'http://localhost');


        // REAL-TIME EVENT STREAM
        if (
            req.method === 'GET' &&
            url.pathname === '/events'
        ) {

            const r = requireRoom(
                url.searchParams.get('room')
            );

            const token =
                url.searchParams.get('token');

            if (!r.players.some(p => p.token === token)) {
                err(403, 'Bad player session.');
            }

            res.writeHead(200, {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-store, no-transform',
                'Connection': 'keep-alive',
                'X-Accel-Buffering': 'no'
            });

            r.clients.set(res, token);

            const p = r.players.find(
                x => x.token === token
            );

            p.connected = true;

            notify(r);

            const heartbeat = setInterval(() => {
                try {
                    res.write(': ping\n\n');
                } catch {}
            }, 20000);

            req.on('close', () => {
                clearInterval(heartbeat);

                r.clients.delete(res);

                p.connected = [
                    ...r.clients.values()
                ].includes(token);

                notify(r);
            });

            return;
        }


        // ROUTE API REQUESTS
        if (
            req.method === 'POST' &&
            url.pathname.startsWith('/api/')
        ) {
            return await api(req, res, url);
        }


        // STATIC WEBSITE FILES
        if (req.method !== 'GET') {
            err(405, 'Method not allowed.');
        }

        const filename =
            url.pathname === '/'
                ? 'index.html'
                : url.pathname.replace(/^\//, '');

        if (
            !['index.html', 'style.css', 'app.js']
                .includes(filename)
        ) {
            err(404, 'Not found.');
        }

        const data = fs.readFileSync(
            path.join(assets, filename)
        );

        res.writeHead(200, {
            'Content-Type': MIME[path.extname(filename)],
            'Cache-Control': 'no-cache',
            'X-Content-Type-Options': 'nosniff'
        });

        res.end(data);


    } catch (e) {

        if (!res.headersSent) {
            json(res, e.status || 500, {
                error: e.status
                    ? e.message
                    : 'Unexpected server error'
            });

        } else {
            res.end();
        }
    }
});


// ==========================================
// 9. AUTOMATIC ROOM CLEANUP
// ==========================================

setInterval(() => {

    for (const [code, r] of rooms) {

        if (Date.now() - r.created > MAX_ROOM_AGE) {

            for (const [res] of r.clients) {
                res.end();
            }

            rooms.delete(code);
        }
    }

}, 60 * 60 * 1000).unref();


// ==========================================
// 10. START SERVER
// ==========================================

server.listen(PORT, '0.0.0.0', () => {
    console.log(
        `After Hours running at http://localhost:${PORT}`
    );

    console.log(
        `Total cards loaded: ${baseCards.length}`
    );

    console.log(`Truth: ${truthCards.length}`);
    console.log(`Dare: ${dareCards.length}`);
    console.log(`Drink: ${drinkCards.length}`);
    console.log(`Challenge: ${challengeCards.length}`);
});
