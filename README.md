# BuildPath

Wenn der Linter zehn Sekunden länger braucht, wird das Release dann auch zehn Sekunden später fertig? BuildPath liest den Abhängigkeitsgraphen einer Build-Pipeline, berechnet früheste Startzeiten und Puffer und simuliert die Verzögerung eines einzelnen Jobs.

## Runner-Pools und Kapazitätsplanung

Die Pipeline kann auf mehreren Arten von Runnern mit begrenzten Plätzen ausgeführt werden. Der Simulator bestimmt Start, Ende und kapazitätsbedingte Wartezeit jedes Jobs. Ein HTML-Zeitplan zeigt, welche Jobs parallel laufen und wie stark jeder Pool ausgelastet ist.

![Zeitplan des Release-Beispiels](docs/preview.png)

```bash
node capacity.mjs examples/release.json examples/pools.json
node capacity.mjs examples/release.json examples/pools.json --html > runner-plan.html
node --test tests/*.test.mjs
```

Die unbegrenzte Pipeline liefert eine Vergleichszeit. Bei beschränkten Kapazitäten verwendet der Simulator Abhängigkeitslängen zur Priorisierung und gibt eine mathematische Untergrenze zusätzlich zum gefundenen Plan aus. [Ereignismodell und Interpretation](docs/runner-pools.md)

## Beispiel

Node.js 18+ genügt. Die Eingabedatei enthält eine kleine Pipeline mit zwei parallelen Zweigen.

```bash
node cli.mjs examples/pipeline.json
node cli.mjs examples/pipeline.json --delay lint 60
node --test tests/*.test.mjs
```

Der ursprüngliche Lauf dauert **75 Sekunden**. Der Linter hat **55 Sekunden Puffer**. Eine Verlängerung um 60 Sekunden verschiebt das Ende daher auf **80 Sekunden**.

## Eingabe und Ergebnis

Jeder Job hat eine eindeutige `id`, eine positive ganzzahlige Dauer `seconds` und die Liste seiner direkten Vorgänger `needs`. Die Reihenfolge in der Datei spielt für die berechneten Zeiten keine Rolle. Mehrere Start- und Endpunkte sind erlaubt. Fehlende Abhängigkeiten, doppelte IDs, Zyklen und Summen außerhalb des sicheren Ganzzahlbereichs ergeben Exitcode 2.

| Ergebnis | Bedeutung |
| --- | --- |
| `start`, `finish` | Frühester Start und frühestes Ende ab Pipeline-Start |
| `latestStart`, `slack` | Spätester Start ohne Terminverschiebung und verfügbarer Puffer |
| `criticalEdges` | Zeitlich direkt anschließende Abhängigkeiten zwischen kritischen Jobs |

## Algorithmus und Modell

Der Vorwärtsdurchlauf plant einen Job ein, wenn alle Vorgänger abgeschlossen sind. Sein frühester Start ist das späteste Ende seiner Vorgänger. Im Rückwärtsdurchlauf begrenzt der früheste der zulässigen Nachfolgerstarts den spätesten Abschluss eines Jobs. Gleich lange kritische Zweige bleiben im Ergebnis sichtbar. Beide Durchläufe zusammen benötigen lineare Zeit und linearen Speicher in der Zahl der Jobs und Kanten.

Das Modell setzt sofort verfügbare Runner und feste Laufzeiten voraus. Warteschlangen, Caches und manuelle Freigaben müssen als eigene Zeiten modelliert werden.
