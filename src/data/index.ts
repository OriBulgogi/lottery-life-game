import type { GameData } from "../engine/lifeEngine";
import type { ActionDef, CountryData, EventDef, Job, LotteryRules, PostDef, ThemeDef, WealthTier } from "../engine/types";
import actions from "./actions.json";
import kr from "./countries/kr.json";
import events from "./events.json";
import lottery from "./lottery.json";
import posts from "./posts.json";
import setup from "./setup.json";
import themes from "./themes.json";

export const gameData: GameData = {
  country: kr as CountryData,
  events: events as EventDef[],
  posts: posts as PostDef[],
  actions: actions as ActionDef[],
  themes: themes as ThemeDef[],
  lottery: lottery as LotteryRules,
  jobs: setup.jobs as Job[],
  wealth: setup.wealth as WealthTier[],
};

export const AGE_OPTIONS: { age: number; label: string }[] = setup.ages;
