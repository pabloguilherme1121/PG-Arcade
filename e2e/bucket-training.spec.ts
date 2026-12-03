import { expect, test } from '@playwright/test';

for (const width of [320,390]) test(`bucket training goals preserve the classic record at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:844});
 await page.addInitScript(()=>localStorage.setItem('pg-arcade-progress-v1',JSON.stringify({records:{baldes:500}})));
 await page.goto('./#/jogar/baldes');
 const game=page.locator('[data-final-game="baldes"]');
 const mode=game.getByRole('combobox',{name:'Modo',exact:true});
 await mode.selectOption('training');
 const level=game.getByRole('combobox',{name:'Dificuldade',exact:true});
 await level.selectOption('easy');
 await expect(game.locator('.final-instructions')).toContainText('5 litros no recipiente');
 await game.getByRole('button',{name:'Encher 5 L',exact:true}).click();
 await expect(game.getByRole('status')).toContainText('Treino concluído');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.baldes)).toBe(500);
 await game.getByRole('button',{name:'Desfazer ação',exact:true}).click();
 await expect(game.getByRole('status')).not.toContainText('Treino concluído');
 await level.selectOption('hard');
 await expect(game.locator('.final-instructions')).toContainText('1 litro no recipiente');
 for(const name of ['Encher 3 L','Transferir 3 → 5','Encher 3 L','Transferir 3 → 5','Esvaziar 5 L','Transferir 3 → 5'])await game.getByRole('button',{name,exact:true}).click();
 await expect(game.getByRole('status')).toContainText('Treino concluído');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pg-arcade-progress-v1')!).records.baldes)).toBe(500);
 await mode.selectOption('classic');
 await expect(game.locator('.final-instructions')).toContainText('4 litros no recipiente');
 await expect(game.getByRole('status')).toContainText('Recorde: 500');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
