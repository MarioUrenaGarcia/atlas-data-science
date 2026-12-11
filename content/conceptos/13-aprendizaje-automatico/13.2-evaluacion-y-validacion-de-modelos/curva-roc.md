---
id: curva-roc
titulo: Curva ROC
titulo_en: ROC curve
alias:
  - curva de características operativas del receptor
  - receiver operating characteristic
modulo: 13
submodulo: '13.2'
orden: 7
nivel: basico
prerrequisitos:
  - especificidad
relaciones:
  - tipo: contrasta
    id: curva-precision-recall
etiquetas:
  - tasa de verdaderos positivos
  - tasa de falsos positivos
  - umbral
  - diagnóstico
  - clasificación binaria
resumen: >
  Curva que muestra, para todos los umbrales posibles, la sensibilidad contra la tasa de falsos positivos.
  Resume en una sola figura el compromiso entre detectar positivos y dar falsas alarmas.
formula: '\text{ROC}: \; t \mapsto \big(\text{TFP}(t), \text{TVP}(t)\big) = \big(P(S \ge t \mid Y = 0),\ P(S \ge t \mid Y = 1)\big)'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: sensibilidad
    vista: roc
    valores:
      umbral: 1
      separacion: 2
      prevalencia: 0.3
      n: 600
    casos:
      - nombre: 'Riesgo cardiaco'
        descripcion: 'Una puntuación que separa bien a quienes tendrán un infarto: la curva se pega a la esquina superior izquierda.'
        valores: {umbral: 1, separacion: 2, prevalencia: 0.3, n: 600}
      - nombre: 'Puntuación sin información'
        descripcion: 'Con separación 0 la curva sigue la diagonal: cada umbral gana tanta sensibilidad como falsas alarmas.'
        valores: {umbral: 0, separacion: 0, prevalencia: 0.3, n: 600}
      - nombre: 'Casi perfecta'
        descripcion: 'Con separación 4 hay umbrales con sensibilidad alta y casi ninguna falsa alarma.'
        valores: {umbral: 2, separacion: 4, prevalencia: 0.3, n: 600}
referencias:
  - clave: hastie-esl
  - clave: james-isl
  - clave: bishop
publicado: true
---

## Intuición

Un modelo asigna a cada paciente una puntuación de riesgo de infarto. Para tomar decisiones hay que elegir un umbral: por encima, se recomienda un tratamiento preventivo. Cada umbral produce su propia matriz de confusión, con su sensibilidad y su tasa de falsos positivos. Mirar un umbral a la vez es incómodo, y elegirlo depende de costos que pueden cambiar.

La curva ROC muestra todos los umbrales a la vez. Cada punto es un umbral: su coordenada horizontal es la fracción de sanos que darían una falsa alarma y la vertical, la fracción de enfermos detectados. Un umbral altísimo no marca a nadie y queda en la esquina $(0, 0)$; uno bajísimo marca a todos y queda en $(1, 1)$. Entre ambos, la curva sube.

La forma de la curva habla del modelo, no del umbral. Si sube rápido y se pega a la esquina superior izquierda, hay umbrales que detectan a casi todos los enfermos con pocas falsas alarmas. Si sigue la diagonal, la puntuación no distingue mejor que una moneda.

## Definición

:::definicion[Curva ROC]
Sea $S$ la puntuación de un clasificador y $Y \in \{0, 1\}$ la clase. Para cada umbral $t$ se definen la tasa de verdaderos positivos $\text{TVP}(t) = P(S \ge t \mid Y = 1)$ y la tasa de falsos positivos $\text{TFP}(t) = P(S \ge t \mid Y = 0)$. La **curva ROC** es el conjunto de puntos $\big(\text{TFP}(t), \text{TVP}(t)\big)$ al recorrer $t$ de $+\infty$ a $-\infty$.
:::

Con una muestra, cada valor distinto de la puntuación es un umbral y la curva empírica es una escalera que va de $(0, 0)$ a $(1, 1)$, con un paso hacia arriba por cada positivo y uno hacia la derecha por cada negativo.

:::nota[Qué representa cada elemento]
- Eje horizontal = fracción de pacientes sanos a los que se trataría sin necesitarlo.
- Eje vertical = fracción de pacientes en riesgo que recibirían el tratamiento.
- Cada punto = un umbral de decisión posible.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** mueve el punto negro a lo largo de la curva; bajarlo lo lleva hacia arriba y a la derecha.
- **$d$, separación:** si aumenta, la curva se acerca a la esquina superior izquierda.
- **$\pi$, proporción de positivos:** no cambia la curva esperada, porque ambas tasas se calculan dentro de cada clase.
:::

:::nota[Qué significa cada símbolo]
- $S$: puntuación; $Y$: clase real; $t$: umbral.
- $\text{TVP}$: tasa de verdaderos positivos o sensibilidad; $\text{TFP}$: tasa de falsos positivos, uno menos la especificidad.
:::

## Cómo usar la visualización

La pestaña "Curva ROC" muestra la curva del modelo en naranja, la diagonal de un clasificador al azar punteada y el punto negro del umbral actual; el área bajo la curva aparece escrita. La pestaña de puntuaciones muestra los histogramas y el umbral correspondiente. La reproducción baja el umbral y el punto avanza hacia $(1, 1)$; con el botón de reinicio parte de $(0, 0)$.

Reproduce y observa que el punto sube cuando el umbral cruza puntuaciones de positivos y avanza a la derecha con las de negativos. Carga la puntuación sin información y compara con la diagonal. Pasa al caso casi perfecto.

## Ejemplo

Ocho pacientes tienen puntuaciones $0.9$, $0.8$, $0.7$, $0.6$, $0.55$, $0.4$, $0.3$ y $0.1$, y clases reales $1, 1, 0, 1, 0, 1, 0, 0$: cuatro positivos y cuatro negativos.

1. Umbral por encima de $0.9$: nadie es positivo, punto $(0, 0)$.
2. Bajando el umbral por las puntuaciones: $0.9$ y $0.8$ son positivos, la curva sube a $(0, 0.25)$ y $(0, 0.5)$.
3. $0.7$ es negativo, avanza a $(0.25, 0.5)$; $0.6$ positivo, sube a $(0.25, 0.75)$; $0.55$ negativo, $(0.5, 0.75)$; $0.4$ positivo, $(0.5, 1)$.
4. $0.3$ y $0.1$ son negativos: $(0.75, 1)$ y $(1, 1)$.
5. El área bajo esa escalera es $0.25 \cdot 0.5 + 0.25 \cdot 0.75 + 0.5 \cdot 1 = 0.8125$, es decir, $13/16$: en 13 de los 16 pares de un positivo y un negativo, el positivo tiene la puntuación más alta.

:::figura[Puntuación sin información: con separación 0 la curva sigue de cerca la diagonal y el área bajo ella queda cerca de 0.5, en esta muestra 0.54.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: auc
vista: roc
valores:
  umbral: 0
  separacion: 0
  prevalencia: 0.3
  n: 600
```
:::

## Propiedades

- **Invariante a la prevalencia:** ambas tasas se calculan dentro de cada clase, así que la curva no cambia con la proporción de positivos.
- **Invariante a transformaciones monótonas:** solo importa el orden de las puntuaciones, no sus valores.
- **Monótona:** al bajar el umbral, ninguna de las dos tasas disminuye.
- **Diagonal como referencia:** un clasificador que asigna puntuaciones al azar produce, en promedio, la diagonal.
- **Pendiente y costos:** el umbral óptimo para unos costos dados es el punto donde la curva toca una recta de pendiente $\frac{(1 - \pi)\,c_{FP}}{\pi\,c_{FN}}$.

:::figura[Casi perfecta: con separación 4 la curva sube casi verticalmente y el umbral actual detecta a la mayoría de los positivos con muy pocas falsas alarmas.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: sensibilidad
vista: roc
valores:
  umbral: 2
  separacion: 4
  prevalencia: 0.3
  n: 600
```
:::

## Errores comunes

- **Elegir el umbral solo con la curva.** La curva no incluye los costos ni la prevalencia; el mejor punto depende de ellos.
- **Usarla con positivos muy raros sin complemento.** Una curva ROC que se ve excelente puede corresponder a una precisión baja; ahí conviene la curva precisión-recall.
- **Confundir el eje horizontal con la especificidad.** Es uno menos la especificidad.
- **Interpretar una curva bajo la diagonal como un modelo inútil.** Es un modelo que ordena al revés; invertir sus decisiones lo vuelve útil.

:::figura[Positivos raros: con 3 % de positivos la curva ROC sigue viéndose buena, pero la precisión del panel es baja; la curva no muestra la proporción de positivos.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: precision
vista: roc
valores:
  umbral: 1.5
  separacion: 2
  prevalencia: 0.03
  n: 2000
```
:::

## Conexiones

Grafica la [[sensibilidad-o-recall|sensibilidad]] contra uno menos la [[especificidad]] para cada umbral de la [[matriz-de-confusion]]. Su resumen es el [[area-bajo-la-curva-roc-auc|área bajo la curva]], y con positivos raros se complementa con la [[curva-precision-recall]]. Sus coordenadas son funciones de supervivencia de la puntuación dentro de cada clase, como la [[funcion-de-supervivencia]].

## Formulario

:::formula[Coordenadas de la curva]
$$
\text{TFP}(t) = P(S \ge t \mid Y = 0), \qquad \text{TVP}(t) = P(S \ge t \mid Y = 1)
$$

- $S$: puntuación del modelo; $t$: umbral; $Y$: clase real.
:::

:::formula[Versión empírica]
$$
\widehat{\text{TFP}}(t) = \frac{FP(t)}{FP(t) + VN(t)}, \qquad \widehat{\text{TVP}}(t) = \frac{VP(t)}{VP(t) + FN(t)}
$$

- Cuentas de la matriz de confusión con el umbral $t$.
:::

:::formula[Pendiente del umbral óptimo]
$$
m^{*} = \frac{(1 - \pi)\,c_{FP}}{\pi\,c_{FN}}
$$

- $\pi$: proporción de positivos; $c_{FP}$, $c_{FN}$: costos de un falso positivo y de un falso negativo.
:::
