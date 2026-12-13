---
id: vectores-autorregresivos-var
titulo: Vectores autorregresivos (VAR)
titulo_en: Vector autoregression (VAR)
alias:
  - VAR(p)
  - modelo VAR
  - autorregresión vectorial
modulo: 11
submodulo: '11.4'
orden: 1
nivel: avanzado
prerrequisitos:
  - modelo-autorregresivo-ar-p
etiquetas:
  - multivariado
  - dinámica conjunta
  - pronóstico
  - macroeconomía
resumen: >
  Un VAR(p) modela varias series a la vez: cada una depende de los p valores pasados de todas. Captura cómo se influyen
  mutuamente y es la base del análisis de impulso-respuesta.
formula: '\mathbf{y}_t = \mathbf{c} + \mathbf{A}_1\mathbf{y}_{t-1} + \cdots + \mathbf{A}_p\mathbf{y}_{t-p} + \boldsymbol\varepsilon_t'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: var
    matriz: [0.5, 0.2, 0.4, 0.3]
referencias:
  - clave: hyndman-fpp
  - clave: shumway-stoffer
publicado: true
---

## Intuición

La inflación, la tasa de interés y el desempleo se mueven juntos: un alza de la inflación lleva al banco central a subir la tasa, eso enfría la economía y el desempleo sube, lo que a su vez baja la inflación. Modelar cada serie por separado ignora esas conexiones. Un **vector autorregresivo** trata las tres como un solo vector: el valor de cada una hoy depende de los valores pasados de todas.

Cada ecuación es una regresión común sobre los rezagos de todas las variables, así que se estima fácilmente. El precio es el número de parámetros: con $k$ variables y $p$ rezagos hay $k^2 p$ coeficientes, que crecen muy rápido. Por eso los VAR se usan con pocas variables y pocos rezagos, y su interés principal no está en cada coeficiente, sino en lo que revelan juntos: quién predice a quién y cómo se propaga un choque.

## Definición

:::definicion[Modelo VAR(p)]
Para un vector $\mathbf{y}_t$ de $k$ series,

$$
\mathbf{y}_t = \mathbf{c} + \mathbf{A}_1\mathbf{y}_{t-1} + \cdots + \mathbf{A}_p\mathbf{y}_{t-p} + \boldsymbol\varepsilon_t, \qquad \boldsymbol\varepsilon_t \sim \mathrm{RB}(\mathbf{0}, \boldsymbol\Sigma),
$$

con matrices $\mathbf{A}_j$ de $k \times k$. Es estacionario si todas las raíces de $\det(\mathbf{I} - \mathbf{A}_1 z - \cdots - \mathbf{A}_p z^p) = 0$ están fuera del círculo unitario, o, equivalentemente para un VAR(1), si los valores propios de $\mathbf{A}_1$ tienen módulo menor que 1. Cada ecuación se estima por mínimos cuadrados.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{y}_t$: vector de las $k$ series en el momento $t$.
- $\mathbf{c}$: vector de constantes.
- $\mathbf{A}_j$: matriz de coeficientes del rezago $j$; su entrada $(i, l)$ es el efecto de la serie $l$ rezagada sobre la serie $i$.
- $\boldsymbol\varepsilon_t$: vector de innovaciones, ruido blanco con matriz de covarianza $\boldsymbol\Sigma$.
- $\det$: determinante; $\mathbf{I}$: matriz identidad.
:::

## Cómo usar la visualización

Los cuatro controles fijan las entradas de $\mathbf{A}_1$: $a_{ij}$ es el efecto del valor de ayer de la serie $j$ sobre la serie $i$. Al reproducir, las dos series simuladas aparecen por tramos. El diagrama de flechas muestra quién influye en quién, con el grosor proporcional al coeficiente, y el plano complejo muestra los valores propios de la matriz con el círculo unitario: el VAR es estacionario si todos quedan dentro. Al terminar, el encabezado calcula el pronóstico a un paso $\mathbf{A}_1\mathbf{y}_t$ desde el último dato.

Experimentos sugeridos: poner en cero el efecto de $y_2$ sobre $y_1$ y ver que la flecha desaparece; subir los efectos propios hasta acercar un valor propio a 1 y observar series muy persistentes; probar $a_{12} = -0.5$ y $a_{21} = 0.5$ para obtener valores propios complejos.

## Ejemplo

VAR(1) con $\mathbf{A}_1 = \begin{pmatrix} 0.5 & 0 \\ 0.4 & 0.3 \end{pmatrix}$ y $\mathbf{c} = \mathbf{0}$. Hoy $\mathbf{y}_t = (2, 1)^\top$.

1. Pronóstico: $\hat{\mathbf{y}}_{t+1} = \mathbf{A}_1\mathbf{y}_t = (0.5 \times 2,\ 0.4 \times 2 + 0.3 \times 1) = (1, 1.1)$.
2. La primera serie no depende de la segunda; la segunda sí depende de la primera.
3. Valores propios: 0.5 y 0.3, ambos con módulo menor que 1; el VAR es estacionario.

:::figura[El VAR del ejemplo: desde (2, 1) el pronóstico es (1, 1.1), solo hay flecha de y₁ hacia y₂ y los valores propios son 0.5 y 0.3.]{componente="ARMAGenerator"}
```yaml
modo: var
matriz: [0.5, 0, 0.4, 0.3]
ultimo: [2, 1]
```
:::

## Propiedades

- **Número de parámetros.** $k^2 p + k$ coeficientes más $k(k + 1)/2$ en $\boldsymbol\Sigma$.
- **Elección de $p$.** Con criterios de información multivariados.
- **Forma de promedios móviles.** $\mathbf{y}_t = \boldsymbol\mu + \sum_j \boldsymbol\Psi_j \boldsymbol\varepsilon_{t-j}$, base de las funciones de impulso-respuesta.

:::figura[Con efectos propios de 0.9 y cruzados de 0.05, los valores propios son 0.95 y 0.85: las series se alejan mucho tiempo de su media.]{componente="ARMAGenerator"}
```yaml
modo: var
matriz: [0.9, 0.05, 0.05, 0.9]
```
:::

:::figura[Con a₁₂ = -0.5 y a₂₁ = 0.5 los valores propios son 0.5 ± 0.5i, de módulo 0.707: las dos series se persiguen en ciclos.]{componente="ARMAGenerator"}
```yaml
modo: var
matriz: [0.5, -0.5, 0.5, 0.5]
```
:::

## Errores comunes

- **Ajustar VAR con muchas variables y pocos datos.** Los parámetros se multiplican y los pronósticos empeoran.
- **Interpretar cada coeficiente aislado.** Los efectos relevantes son dinámicos y conjuntos.
- **Usar VAR en niveles con series cointegradas sin cuidado.** Se pierde la relación de largo plazo; conviene un VECM.

## Conexiones

Generaliza el [[modelo-autorregresivo-ar-p]] con la [[matrices-y-operaciones-con-matrices|multiplicación de matrices]]. De él se derivan la [[causalidad-de-granger]], las [[funciones-de-impulso-respuesta]] y la [[descomposicion-de-varianza-del-error-de-pronostico]]; con [[cointegracion]] se reescribe como [[modelo-de-correccion-de-errores-vectorial-vecm]].

## Formulario

:::formula[VAR(p)]
$$
\mathbf{y}_t = \mathbf{c} + \sum_{j=1}^{p}\mathbf{A}_j\mathbf{y}_{t-j} + \boldsymbol\varepsilon_t
$$

- $\mathbf{A}_j$: matrices de coeficientes; $\boldsymbol\varepsilon_t$: innovaciones con covarianza $\boldsymbol\Sigma$.
:::

:::formula[Pronóstico a un paso de un VAR(1)]
$$
\hat{\mathbf{y}}_{t+1} = \mathbf{c} + \mathbf{A}_1\mathbf{y}_t
$$

- $\mathbf{y}_t$: último vector observado.
:::
