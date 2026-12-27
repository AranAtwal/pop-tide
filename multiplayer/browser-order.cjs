const assert = require('node:assert/strict')

// The room chooses the first seat. Predict the rest of a free-for-all
// independently and keep page indices tied to their original seats.
module.exports = async function openingOrder(pages) {
  const first = await pages[0].evaluate(()=>s.turn)
  assert(Number.isInteger(first) && first>=0 && first<pages.length)
  for (const [i,page] of pages.entries()) {
    assert.deepEqual(await page.evaluate(()=>[seat,s.n,s.turn,myTurn()]),[i,0,first,i===first])
  }
  return pages.map((_,i)=>(first+i)%pages.length)
}
