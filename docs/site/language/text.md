# Text & regular expressions

Use literal operations when the structure is simple, and regular expressions when
you need to recognize a pattern. All of these operations are ordinary commands.

## Search and transform

```sc
let note = "  release=r42  "
let clean = (trim $note)
echo (contains $clean "release=")
echo (replace "release=" "version=" $clean)
```

The library includes [`split`](/library/split), [`join`](/library/join),
[`trim`](/library/trim), [`contains`](/library/contains),
[`replace`](/library/replace), [`slice`](/library/slice), and [`count`](/library/count).

## Extract a capture group

[`match`](/library/match) returns a list of matches. Its optional third argument
chooses a capture group. Group `0` is the complete match; group `1` is the first
parenthesized capture.

```sc
let text = "active=true\nPASSWORD=demo-42"
let passwords = (match "PASSWORD=([A-Za-z0-9-]+)" $text 1)
echo $passwords[0]
```

This extracts `demo-42` without splitting on `=`. An absent match returns an empty
list, so check its size before indexing when a match is uncertain:

```sc
let results = (match "release=(r[0-9]+)" "no release here" 1)
if (count $results) > 0 {
  echo $results[0]
} else {
  echo "No release found"
}
```

## Pattern rules

Patterns use [RE2 syntax](https://github.com/google/re2/wiki/Syntax), implemented by
RE2JS. Lookaround and backreferences are not supported. Double backslashes in a
double-quoted string: write `"\\d+"` to pass the pattern `\d+`.

Group numbers must be existing, non-negative integers. An optional group that did
not participate returns `""`. Matching has pattern, input, and result-count limits;
see the [generated reference](/library/match) for command details.
