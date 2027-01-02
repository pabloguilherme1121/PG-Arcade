import {expect,test} from "@playwright/test";
for(const game of ["tiro","estrelas"]){
  test(`${game}: held number and Space each perform one action`,async({page})=>{
    await page.addInitScript(()=>{Math.random=()=>0;});
    await page.goto(`./#/jogar/${game}`);
    const board=page.locator(".targets-board");await expect(board).toBeVisible();
    await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
    await page.getByRole("button",{name:"Começar rodada",exact:true}).click();
    await board.dispatchEvent("keydown",{key:"1",code:"Digit1",repeat:false});
    await board.dispatchEvent("keydown",{key:"1",code:"Digit1",repeat:true});
    await expect(page.locator("[data-target-accuracy]")).toHaveText("100%");
    await expect(page.locator(".target-premium-hud")).toContainText("1/1");
    await board.focus();
    await board.dispatchEvent("keydown",{key:" ",code:"Space",repeat:false});
    await expect(page.locator(".game-status")).toHaveText("Rodada pausada.");
    await board.dispatchEvent("keydown",{key:" ",code:"Space",repeat:true});
    await expect(page.locator(".game-status")).toHaveText("Rodada pausada.");
    await board.dispatchEvent("keydown",{key:" ",code:"Space",repeat:false});
    await expect(page.getByRole("button",{name:"Pausar",exact:true})).toBeVisible();
  });
}
