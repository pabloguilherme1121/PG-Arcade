import {expect, test, type Locator} from "@playwright/test";

type Point = {clientX:number;clientY:number};
async function gesture(board:Locator,type:string,touches:Point[],changedTouches:Point[] = []) {
  await board.evaluate((el,data)=>{
    const event=new Event(data.type,{bubbles:true,cancelable:true});
    Object.defineProperty(event,"touches",{value:data.touches});
    Object.defineProperty(event,"changedTouches",{value:data.changedTouches});
    el.dispatchEvent(event);
  },{type,touches,changedTouches});
}
const point=(clientX:number,clientY:number)=>({clientX,clientY});

test("Snake does not queue an old swipe after reset and restart",async({page})=>{
  await page.goto("./#/jogar/snake");
  const board=page.locator(".snake-board");await expect(board).toBeVisible();
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
  await page.getByRole("button",{name:"Jogar",exact:true}).click();
  await gesture(board,"touchstart",[point(100,150)]);
  await page.getByRole("button",{name:"Nova partida",exact:true}).click();
  await page.getByRole("button",{name:"Jogar",exact:true}).click();
  await gesture(board,"touchend",[],[point(100,100)]);
  await expect(page.locator("[data-snake-queued]")).toHaveText("Livre");
  await page.clock.runFor(160);
  await expect(board).toHaveAttribute("data-facing","right");
});

test("Snake pauses once while Space is held",async({page})=>{
  await page.goto("./#/jogar/snake");
  const board=page.locator(".snake-board");await expect(board).toBeVisible();
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
  await page.getByRole("button",{name:"Jogar",exact:true}).click();
  await board.focus();
  await board.dispatchEvent("keydown",{key:" ",code:"Space",repeat:false});
  await expect(board).toHaveAttribute("data-play-status","paused");
  await board.dispatchEvent("keydown",{key:" ",code:"Space",repeat:true});
  await expect(board).toHaveAttribute("data-play-status","paused");
  await board.dispatchEvent("keydown",{key:" ",code:"Space",repeat:false});
  await expect(board).toHaveAttribute("data-play-status","running");
});

test("Snake ignores a gesture begun during pause even after play resumes",async({page})=>{
  await page.goto("./#/jogar/snake");
  const board=page.locator(".snake-board");await expect(board).toBeVisible();
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
  await page.getByRole("button",{name:"Jogar",exact:true}).click();
  await page.getByRole("button",{name:"Pausar",exact:true}).click();
  await gesture(board,"touchstart",[point(100,150)]);
  await page.getByRole("button",{name:"Continuar",exact:true}).click();
  await gesture(board,"touchend",[],[point(100,100)]);
  await expect(page.locator("[data-snake-queued]")).toHaveText("Livre");
  await page.clock.runFor(160);
  await expect(board).toHaveAttribute("data-facing","right");
});
