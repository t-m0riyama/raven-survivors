// ESLint rule used by lint.py: numbered things are written as GIFT.VAMPIRISM, not 6.
// A misspelt name is undefined, which would silently switch its effect off.

// Where each table of numbers belongs, as source text: list[n], call(n), value === n or value = n.
const INDEX = {
  L: "SKILL",
  "save.perks": "PERK",
  gearStats: "STAT",
  "save.challenges": "RUN",
  "save.open": "HERO",
  colors: "HERO",
  forms: "FORM",
};
const CALL = {
  // function: [which argument, table]
  "gifts.has": [0, "GIFT"],
  "gifts.add": [0, "GIFT"],
  "deals.has": [0, "DEAL"],
  "deals.add": [0, "DEAL"],
  "unique.has": [0, "RELIC"],
  element: [1, "ELEMENT"],
  enemy: [0, "BOSS"],
  elite: [0, "ELITE"],
  recruit: [0, "ROLE"],
  addTroops: [0, "TROOP"],
  "soul.attacks.includes": [0, "FORM"],
  soulWave: [0, "FORM"],
  soulPower: [0, "FORM"],
};
const VALUE = {
  runKind: "RUN",
  id: "HERO",
  hero: "HERO",
  "e.b": "BOSS",
  "e.elite": "ELITE",
  "source.elite": "ELITE",
  "e.role": "ROLE",
  role: "ROLE",
  "e.k": "MOB",
  "q.k": "TROOP",
  "soul.form": "FORM",
  form: "FORM",
  "war.formation": "FORMATION",
};
// Bosses 1 and 2 share the colours of the heroes with those numbers.
const SHARED = new Set(["colors"]);
const TABLES = new Set([...Object.values(INDEX), ...Object.values(CALL).map((c) => c[1]), ...Object.values(VALUE)]);

export default {
  create(context) {
    const code = context.sourceCode;
    const textOf = (node) => code.getText(node).replaceAll("?.", ".");
    const names = {};
    const uses = [];
    const places = [];
    const clues = new Map(); // variable -> [[node, table]], what its number stands for
    const expect = (node, table, shared = false) => {
      if (!table) return;
      places.push([node, table]);
      if (!shared) clue(node, table);
    };

    // k, n and i mean something else in every function, so no list can name their
    // table. But one variable should rarely stand for numbers from two of them. Where
    // it does on purpose, end the line with: // eslint-disable-line raven/names
    function clue(node, table) {
      if (!table || node.type !== "Identifier" || VALUE[node.name]) return;
      let scope = code.getScope(node);
      while (scope && !scope.set.has(node.name)) scope = scope.upper;
      const variable = scope?.set.get(node.name);
      if (!variable) return;
      if (!clues.has(variable)) clues.set(variable, []);
      clues.get(variable).push([node, table]);
    }
    const tableOf = (node) =>
      node.type === "MemberExpression" && !node.computed && TABLES.has(node.object.name) ? node.object.name : VALUE[textOf(node)];

    function check(node, table) {
      if (node.type === "ConditionalExpression") {
        check(node.consequent, table);
        check(node.alternate, table);
      } else if (node.type === "MemberExpression" && node.object.type === "ArrayExpression") {
        for (const item of node.object.elements) check(item, table); // [STAT.MOVE, STAT.HASTE][id]
      } else if (node.type === "Literal" && typeof node.value === "number")
        context.report({ node, message: `Write ${node.value} as a name from ${table}.` });
      else if (node.type === "MemberExpression" && TABLES.has(node.object.name) && node.object.name !== table)
        context.report({ node, message: `${textOf(node)} is used where ${table} belongs.` });
    }

    return {
      VariableDeclarator({ id, init }) {
        if (TABLES.has(id.name) && init?.type === "ObjectExpression")
          names[id.name] = new Set(init.properties.map((p) => p.key.name));
        else if (init) clue(id, tableOf(init));
      },
      MemberExpression(node) {
        if (TABLES.has(node.object.name)) uses.push(node);
        else if (node.computed) expect(node.property, INDEX[textOf(node.object)], SHARED.has(textOf(node.object)));
      },
      CallExpression(node) {
        const [position, table] = CALL[textOf(node.callee)] ?? [];
        if (node.arguments[position]) expect(node.arguments[position], table);
      },
      BinaryExpression({ left, right, operator }) {
        if (!/^[=!<>]/.test(operator) || /^(<<|>>)/.test(operator)) return;
        expect(right, VALUE[textOf(left)]);
        expect(left, VALUE[textOf(right)]);
        clue(left, tableOf(right));
        clue(right, tableOf(left));
      },
      AssignmentExpression({ left, right, operator }) {
        if (operator === "=") expect(right, VALUE[textOf(left)]);
      },
      "Program:exit"(program) {
        for (const table of TABLES)
          if (!names[table]) context.report({ node: program, message: `The table ${table} is not defined.` });
        for (const node of uses)
          if (!node.computed && names[node.object.name] && !names[node.object.name].has(node.property.name))
            context.report({ node, message: `${textOf(node)} is not defined.` });
        for (const [node, table] of places) check(node, table);
        for (const found of clues.values()) {
          const other = found.find(([, table]) => table !== found[0][1]);
          if (other) context.report({ node: other[0], message: `${other[0].name} stands for both ${found[0][1]} and ${other[1]}. If on purpose, add: // eslint-disable-line raven/names` });
        }
      },
    };
  },
};
