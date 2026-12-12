---
id: region-de-rechazo-y-valor-critico
titulo: Región de rechazo y valor crítico
titulo_en: Rejection region and critical value
alias:
  - región crítica
  - valor crítico
  - zona de rechazo
modulo: 6
submodulo: '6.4'
orden: 3
nivel: basico
prerrequisitos:
  - estadistico-de-prueba
etiquetas:
  - inferencia
  - pruebas de hipótesis
  - región crítica
  - decisión
resumen: >
  La región de rechazo es el conjunto de valores del estadístico que llevan a rechazar la hipótesis nula; sus
  límites son los valores críticos, elegidos para que la probabilidad de caer ahí bajo la nula sea alfa.
formula: 'R = \{\mathbf{x} : |z(\mathbf{x})| > z_{1-\alpha/2}\},\qquad P_{H_0}(\mathbf{X} \in R) = \alpha'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: potencia
    efecto: 0.4
    n: 25
    colas: dos-colas
    verdad: nula
referencias:
  - clave: casella-berger
    capitulo: '8'
  - clave: degroot
publicado: true
---

## Intuición

Antes de recoger datos conviene fijar la regla de decisión: "si el estadístico supera tal valor, rechazo $H_0$". Esa frontera es el **valor crítico** y la zona más allá de ella es la **región de rechazo**. Se elige de modo que, si $H_0$ fuera cierta, el estadístico caería ahí solo con una probabilidad pequeña $\alpha$, por ejemplo 5 %.

La región se coloca en el lado o los lados donde la alternativa empujaría al estadístico. Si interesan desviaciones en ambas direcciones, se reparte $\alpha$ entre las dos colas; si solo en una, toda la probabilidad va a esa cola y el valor crítico queda más cerca del centro.

## Definición

:::definicion[Región de rechazo]
La **región de rechazo** $R$ es el conjunto de muestras (o de valores del estadístico) para las que se rechaza $H_0$. Una prueba tiene **nivel** $\alpha$ si $\sup_{\theta \in \Theta_0} P_\theta(\mathbf{X} \in R) \le \alpha$. Los **valores críticos** son los límites de $R$.
:::

Para la prueba $z$ de una media:
$$
R_{\ne} = \{|z| > z_{1-\alpha/2}\},\qquad R_{>} = \{z > z_{1-\alpha}\},\qquad R_{<} = \{z < -z_{1-\alpha}\}.
$$

:::nota[Qué significa cada símbolo]
- $R$: región de rechazo; $\mathbf{X}$: muestra aleatoria; $z$: estadístico calculado con ella; $R_{\ne}$, $R_{>}$, $R_{<}$: regiones bilateral, de cola derecha y de cola izquierda.
- $\alpha$: nivel de significancia; $\theta$: parámetro; $P_\theta$: probabilidad cuando el parámetro vale $\theta$; $\Theta_0$: valores del parámetro bajo $H_0$; $\sup$: supremo.
- $z_q$: cuantil $q$ de la normal estándar ($z_{0.975} = 1.96$, $z_{0.95} = 1.645$).
:::

## Cómo usar la visualización

Las zonas sombreadas bajo la curva azul son la región de rechazo, con área $\alpha$ si $H_0$ es cierta; las líneas discontinuas son los valores críticos. Los estudios se generan bajo la nula.

Experimentos sugeridos:

1. Con $\alpha = 0.05$ y dos colas, los valores críticos son $\pm 1.96$ y cerca del 5 % de los estudios caen en la región.
2. Cambiar a cola derecha: todo el 5 % se concentra a la derecha y el valor crítico baja a 1.645.
3. Bajar $\alpha$ a 0.01: la región se encoge y los valores críticos se alejan a $\pm 2.576$.

## Ejemplo

Varillas de acero de longitud nominal 500 mm, con $\sigma = 6$ mm: $z = -1.83$ con $n = 25$.

1. Dos colas al 5 %: $R = \{|z| > 1.96\}$; $|-1.83| < 1.96$, no se rechaza.
2. Cola izquierda al 5 %: $R = \{z < -1.645\}$; $-1.83 < -1.645$, se rechaza.
3. En términos de la media: dos colas rechaza si $\bar{x} < 500 - 1.96 \times 1.2 = 497.65$ o $\bar{x} > 502.35$.
4. La media observada, 497.8, queda justo fuera de esa región.

:::figura[Prueba de cola izquierda para las varillas, que interesa si salen cortas: el valor crítico está en -1.645.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: -0.35
n: 25
colas: menor
verdad: nula
```
:::

## Propiedades

- **Tamaño de la región y α:** cuanto menor es $\alpha$, menor la región y más difícil rechazar.
- **Forma según la alternativa:** bilateral para $\ne$, unilateral para $>$ o $<$.
- **Equivalencia con el valor p:** rechazar porque el estadístico cae en $R$ equivale a que el valor p sea menor que $\alpha$.
- **Regiones óptimas:** el lema de Neyman-Pearson indica cómo elegir la región con mayor potencia para un nivel dado.

:::figura[Nivel 0.01 con dos colas: los valores críticos se alejan y la región se reduce.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.4
n: 25
alfa: 0.01
verdad: nula
```
:::

## Errores comunes

- **Fijar el valor crítico después de ver el estadístico.** La región debe decidirse de antemano.
- **Elegir una cola porque el resultado salió en esa dirección.** Duplica en la práctica la probabilidad de error tipo I.
- **Confundir el valor crítico con el valor p.** El crítico es un umbral para el estadístico; el valor p es una probabilidad.

:::figura[Una cola en la dirección equivocada: con efecto positivo y región a la izquierda, la prueba casi nunca rechaza.]{componente="HypothesisTestViz"}
```yaml
modo: potencia
efecto: 0.4
n: 25
colas: menor
verdad: alternativa
```
:::

## Conexiones

La región se define sobre el [[estadistico-de-prueba]] y determina el [[error-tipo-i-y-error-tipo-ii]] y el [[nivel-de-significancia]]. La comparación entre regiones de una y dos colas está en [[pruebas-de-una-y-dos-colas]], y la elección óptima en el [[lema-de-neyman-pearson]].

## Formulario

:::formula[Nivel de la prueba]
$$
\sup_{\theta \in \Theta_0} P_\theta(\mathbf{X} \in R) \le \alpha
$$

- $\sup$: supremo; $\theta$: parámetro; $\Theta_0$: valores bajo $H_0$; $P_\theta$: probabilidad cuando el parámetro vale $\theta$; $\mathbf{X}$: datos; $R$: región de rechazo; $\alpha$: nivel.
:::

:::formula[Regiones de la prueba z]
$$
|z| > z_{1-\alpha/2},\qquad z > z_{1-\alpha},\qquad z < -z_{1-\alpha}
$$

- $z$: estadístico observado; $z_q$: cuantil normal; $\alpha$: nivel. Son, en orden, las regiones bilateral, de cola derecha y de cola izquierda.
:::

:::formula[Región en la escala de la media]
$$
\bar{x} < \mu_0 - z_{1-\alpha/2}\frac{\sigma}{\sqrt{n}}\quad \text{o}\quad \bar{x} > \mu_0 + z_{1-\alpha/2}\frac{\sigma}{\sqrt{n}}
$$

- $\bar{x}$: media muestral; $\mu_0$: media bajo $H_0$; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $\sigma/\sqrt{n}$: error estándar.
:::
