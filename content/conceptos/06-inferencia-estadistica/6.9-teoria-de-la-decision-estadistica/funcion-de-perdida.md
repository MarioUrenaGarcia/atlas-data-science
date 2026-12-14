---
id: funcion-de-perdida
titulo: Función de pérdida (cuadrática, absoluta, 0-1)
titulo_en: Loss function (squared, absolute, 0-1)
alias:
  - pérdida cuadrática
  - pérdida absoluta
  - pérdida 0-1
modulo: 6
submodulo: '6.9'
orden: 1
nivel: avanzado
prerrequisitos:
  - error-cuadratico-medio
etiquetas:
  - teoría de la decisión
  - pérdida
  - estimación
resumen: >
  Asigna un costo L(θ, d) a tomar la decisión d cuando el valor verdadero es θ. La cuadrática lleva a
  la media, la absoluta a la mediana y la 0-1 a la moda de la distribución del parámetro.
formula: 'L(\theta, d) = (d - \theta)^2,\qquad L(\theta, d) = |d - \theta|,\qquad L(\theta, d) = \mathbf{1}\{|d - \theta| > \varepsilon\}'
visualizacion:
  componente: DecisionRiskViz
  parametros:
    modo: perdidas
    perdida: cuadratica
    a: 3
    b: 7
referencias:
  - clave: casella-berger
  - clave: wasserman
publicado: true
---

## Intuición

Una empresa debe anunciar qué proporción de sus clientes renovará el contrato el próximo año; su incertidumbre sobre ese valor está descrita por una distribución. ¿Qué número anunciar? Depende de cuánto cuesta equivocarse. Si los errores grandes son mucho peores que los pequeños, conviene castigarlos al cuadrado; si lo que importa es el tamaño del error sin agravantes, en valor absoluto; si solo importa acertar con cierta tolerancia y cualquier fallo cuesta igual, la pérdida es 0 o 1.

La función de pérdida traduce esa preferencia a números: $L(\theta, d)$ es el costo de decidir $d$ cuando el valor verdadero es $\theta$. Una vez elegida, la mejor decisión es la que minimiza la pérdida esperada, y cada pérdida conduce a un resumen distinto de la distribución: la media con la cuadrática, la mediana con la absoluta y la moda con la 0-1. Con una distribución asimétrica los tres resúmenes difieren, y la elección de la pérdida cambia la respuesta.

## Definición

:::definicion[Función de pérdida]
Sea $\Theta$ el espacio de parámetros y $\mathcal{D}$ el espacio de decisiones. Una **función de pérdida** es $L: \Theta \times \mathcal{D} \to [0, \infty)$, con $L(\theta, d)$ el costo de la decisión $d$ cuando el estado verdadero es $\theta$. Para estimar un parámetro real ($\mathcal{D} = \Theta \subseteq \mathbb{R}$) las más usadas son
$$
L_2(\theta, d) = (d - \theta)^2,\qquad L_1(\theta, d) = |d - \theta|,\qquad L_{0\text{-}1}(\theta, d) = \mathbf{1}\{|d - \theta| > \varepsilon\}.
$$
Si la incertidumbre sobre $\theta$ es una distribución $\pi$, la decisión óptima minimiza $\mathbb{E}_\pi[L(\theta, d)]$: la media de $\pi$ con $L_2$, una mediana con $L_1$ y, cuando $\varepsilon \to 0$, la moda con $L_{0\text{-}1}$.
:::

:::nota[Qué significa cada símbolo]
- $\theta$: valor verdadero del parámetro; $\Theta$: valores posibles; $d$: decisión o estimación; $\mathcal{D}$: decisiones posibles.
- $L$: función de pérdida; $L_2$, $L_1$, $L_{0\text{-}1}$: pérdidas cuadrática, absoluta y 0-1.
- $\varepsilon$: tolerancia de la pérdida 0-1; $\mathbf{1}\{\cdot\}$: indicadora; $\pi$: distribución que describe la incertidumbre; $\mathbb{E}_\pi$: esperanza con respecto a $\pi$.
:::

## Cómo usar la visualización

Arriba está la incertidumbre sobre la proporción de clientes que renuevan, una distribución Beta, con su media, mediana y moda. Una decisión $d$ recorre de 0 a 1; la curva punteada es la pérdida $L(\theta, d)$ para cada $\theta$ posible con el $d$ actual. Abajo se traza la pérdida esperada de cada decisión; al final se marca su mínimo.

Experimentos sugeridos:

1. Con la pérdida cuadrática, comprobar que el mínimo coincide con la media.
2. Cambiar a la pérdida absoluta: el mínimo se mueve a la mediana.
3. Con la pérdida 0-1, el mínimo queda cerca de la moda; hacer la distribución simétrica ($a = b$) para que los tres resúmenes coincidan.

## Ejemplo

La incertidumbre sobre la proporción es Beta(3, 7).

1. Pérdida cuadrática: la decisión óptima es la media, $3/(3 + 7) = 0.300$.
2. Pérdida absoluta: la mediana de la Beta(3, 7), aproximadamente $0.286$.
3. Pérdida 0-1 con tolerancia pequeña: la moda, $(3 - 1)/(3 + 7 - 2) = 0.250$.
4. Si se anuncia 0.25 y la pérdida es cuadrática, la pérdida esperada aumenta en $(0.30 - 0.25)^2 = 0.0025$ respecto a anunciar la media, porque $\mathbb{E}[(\theta - d)^2] = \operatorname{Var}(\theta) + (\mathbb{E}[\theta] - d)^2$.

:::figura[Pérdida absoluta con la misma distribución: la curva de pérdida esperada tiene su mínimo en la mediana, entre la moda y la media.]{componente="DecisionRiskViz"}
```yaml
modo: perdidas
perdida: absoluta
a: 3
b: 7
```
:::

## Propiedades

- **Cuadrática:** $\mathbb{E}[(\theta - d)^2] = \operatorname{Var}(\theta) + (\mathbb{E}[\theta] - d)^2$, minimizada por la media; castiga mucho los errores grandes.
- **Absoluta:** la derivada de $\mathbb{E}|\theta - d|$ es $2F(d) - 1$, que se anula en la mediana; es más robusta ante colas pesadas.
- **0-1:** la pérdida esperada es $1 - P(|\theta - d| \le \varepsilon)$; se minimiza en el centro del intervalo de longitud $2\varepsilon$ con más probabilidad, que tiende a la moda.
- **Pérdidas asimétricas:** $L = c_1 (d - \theta)^{+} + c_2 (\theta - d)^{+}$ lleva al cuantil $c_2/(c_1 + c_2)$, útil cuando sobrestimar y subestimar cuestan distinto.
- **En pruebas de hipótesis,** la pérdida 0-1 cuenta los errores de tipo I y II.

:::figura[Pérdida 0-1 con una distribución Beta(2, 10) muy asimétrica: la decisión óptima queda junto a la moda, lejos de la media.]{componente="DecisionRiskViz"}
```yaml
modo: perdidas
perdida: cero-uno
a: 2
b: 10
```
:::

## Errores comunes

- **Usar siempre la media como estimación.** Solo es óptima con pérdida cuadrática.
- **Pensar que la pérdida es un detalle técnico.** Con distribuciones asimétricas cambia la decisión.
- **Confundir pérdida con riesgo.** La pérdida evalúa una decisión y un valor de $\theta$; el riesgo promedia la pérdida sobre los datos posibles.

:::figura[Distribución simétrica Beta(5, 5) con pérdida cuadrática: media, mediana y moda coinciden en 0.5 y todas las pérdidas llevan a la misma decisión.]{componente="DecisionRiskViz"}
```yaml
modo: perdidas
perdida: cuadratica
a: 5
b: 5
```
:::

## Conexiones

Promediada sobre los datos da la [[funcion-de-riesgo]]; la cuadrática da el [[error-cuadratico-medio]] de un [[estimador-y-estimacion|estimador]]. Con una distribución sobre el parámetro lleva al [[estimador-de-bayes-y-riesgo-de-bayes]]. La pérdida de Huber de la [[robustez-estadistica]] combina la cuadrática y la absoluta.

## Formulario

:::formula[Pérdidas cuadrática, absoluta y 0-1]
$$
L_2 = (d - \theta)^2,\qquad L_1 = |d - \theta|,\qquad L_{0\text{-}1} = \mathbf{1}\{|d - \theta| > \varepsilon\}
$$

- $d$: decisión; $\theta$: valor verdadero; $\varepsilon$: tolerancia; $\mathbf{1}\{\cdot\}$: indicadora.
:::

:::formula[Descomposición de la pérdida cuadrática esperada]
$$
\mathbb{E}_\pi[(\theta - d)^2] = \operatorname{Var}_\pi(\theta) + (\mathbb{E}_\pi[\theta] - d)^2
$$

- $\pi$: distribución de $\theta$; $\operatorname{Var}_\pi$, $\mathbb{E}_\pi$: su varianza y su media.
:::

:::formula[Condición de la pérdida absoluta]
$$
\frac{\partial}{\partial d}\,\mathbb{E}_\pi|\theta - d| = 2F_\pi(d) - 1 = 0
$$

- $F_\pi$: función de distribución de $\theta$; la solución es la mediana.
:::

:::formula[Pérdida lineal asimétrica]
$$
L(\theta, d) = c_1 (d - \theta)^{+} + c_2 (\theta - d)^{+},\qquad d^{*} = F_\pi^{-1}\Big(\frac{c_2}{c_1 + c_2}\Big)
$$

- $c_1$: costo por unidad de sobrestimar; $c_2$: por unidad de subestimar; $(u)^{+} = \max(u, 0)$; $d^{*}$: decisión óptima, un cuantil de $\pi$.
:::
