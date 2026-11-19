# A standalone language program, independent of missions and game commands.
use "./lib/math.sc"

mut total = 0
for n in [1, 2, 3, 4] {
  if $n == 2 { continue }
  $total = $total + $n
}
while $total < 10 {
  $total = $total + 1
}
echo $total
echo (factorial 5)

type Entry = {label: string, values: list<number>}
let entry: Entry = {label: "sample", values: [2, 3]}
echo $entry.label
echo (count $entry.values)
echo (match "key=([a-z0-9-]+)" "key=example-42" 1)
echo (from-json<Entry> "{\"label\":\"parsed\",\"values\":[7]}")
