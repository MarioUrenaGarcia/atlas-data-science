---
id: modelos-jerarquicos
titulo: Modelos jerárquicos
titulo_en: Hierarchical models
alias:
  - modelos multinivel
  - modelos bayesianos jerárquicos
modulo: 7
submodulo: '7.1'
orden: 30
nivel: intermedio
prerrequisitos:
  - modelo-normal-normal
  - intercambiabilidad
relaciones:
  - tipo: relacionado
    id: contraccion-jerarquica
  - tipo: relacionado
    id: agrupamiento-completo-nulo-y-parcial
etiquetas:
  - modelos multinivel
  - hiperparámetros
  - grupos
  - préstamo de información
resumen: >
  Modelos en los que los parámetros de varios grupos se tratan como extracciones de una distribución
  común con hiperparámetros desconocidos. Cada grupo aprende de los demás en la medida en que se parecen.
formula: 'y_j \mid \theta_j \sim \mathcal{N}(\theta_j, s_j^2),\quad \theta_j \mid \mu, \tau \sim \mathcal{N}(\mu, \tau^2),\quad (\mu, \tau) \sim p(\mu, \tau)'
visualizacion:
  componente: HierarchyLab
  parametros:
    modo: jerarquico
    grupos:
      - nombre: Centro
        y: 4.1
        s: 2.0
      - nombre: Norte
        y: -1.2
        s: 1.5
      - nombre: Sur
        y: 2.5
        s: 2.5
      - nombre: Plaza
        y: 6.8
        s: 3.0
      - nombre: Puerto
        y: 0.3
        s: 1.0
      - nombre: Valle
        y: 3.9
        s: 2.2
      - nombre: Lago
        y: -2.4
        s: 1.8
      - nombre: Mina
        y: 1.7
        s: 1.2
      - nombre: Bosque
        y: 5.2
        s: 2.8
      - nombre: Río
        y: 2.0
        s: 1.6
    eje: cambio en ventas semanales (%)
    tauMax: 6
    contexto: Cambio porcentual en ventas semanales de 10 tiendas de una cadena tras una campaña, cada uno con su error estándar.
referencias:
  - clave: gelman-bda
    capitulo: '5.4'
  - clave: mcelreath
  - clave: murphy
publicado: true
---

## Intuición

Una cadena de 10 tiendas mide el cambio en ventas tras una campaña. Cada tienda tiene su propia estimación, pero con errores grandes: una tienda pequeña puede mostrar 6.8 % por pura suerte. Analizar cada tienda por separado da estimaciones ruidosas; promediarlas todas ignora que las tiendas son distintas.

Un modelo jerárquico supone que los efectos verdaderos de las tiendas son parecidos, pero no iguales: vienen de una distribución común con media $\mu$ y dispersión $\tau$. Lo novedoso es que $\tau$ se estima con los propios datos. Si las tiendas difieren mucho entre sí, $\tau$ resulta grande y cada una conserva su estimación; si se parecen, $\tau$ resulta chico y las estimaciones se acercan a la media de la cadena.

Cada tienda "toma prestada" información de las demás, más cuanto más ruidosa es su propia estimación. Por eso la estimación jerárquica de la tienda Plaza (6.8 % con error 3.0) baja a 3.1 %, mientras que la de Puerto (0.3 % con error 1.0) casi no se mueve.

## Definición

:::definicion[Modelo jerárquico normal]
Para $J$ grupos con estimaciones $y_j$ y errores estándar conocidos $s_j$,
$$
y_j \mid \theta_j \sim \mathcal{N}(\theta_j, s_j^2), \qquad \theta_j \mid \mu, \tau \overset{\text{iid}}{\sim} \mathcal{N}(\mu, \tau^2), \qquad (\mu, \tau) \sim p(\mu, \tau).
$$
La posterior conjunta es $p(\theta, \mu, \tau \mid y) \propto p(\mu, \tau)\prod_j \mathcal{N}(\theta_j; \mu, \tau^2)\,\mathcal{N}(y_j; \theta_j, s_j^2)$.
:::

donde $\theta_j$ es el efecto verdadero del grupo $j$; $\mu$ la media común; $\tau$ la desviación entre grupos; $p(\mu, \tau)$ el hiperprior; $\mathcal{N}(x; m, v)$ la densidad normal de media $m$ y varianza $v$.

Integrando las $\theta_j$, las estimaciones son marginalmente $y_j \mid \mu, \tau \sim \mathcal{N}(\mu, s_j^2 + \tau^2)$, lo que permite calcular la posterior de $\tau$ en una rejilla. Aquí se usa un prior plano para $\mu$ y uniforme para $\tau$ en $[0, 6]$.

## Cómo usar la visualización

Las tiendas entran al modelo una por una. Arriba, cada fila muestra el dato de la tienda (círculo hueco) con su banda de dos errores estándar y la estimación jerárquica (punto azul); la línea ámbar es la media común. Abajo, la posterior de $\tau$.

Experimentos sugeridos:

1. Con 2 tiendas, observa que la posterior de $\tau$ es casi plana: dos grupos dicen poco sobre la dispersión.
2. Avanza y observa que la posterior de $\tau$ se concentra y las estimaciones se reacomodan.
3. Al final, compara Plaza y Puerto: la primera se mueve 3.7 puntos, la segunda casi nada.

## Ejemplo

Diez tiendas, con prior plano en $\mu$ y uniforme en $\tau \in [0, 6]$.

1. Media agrupada (si todas fueran iguales): $1.3 \pm 0.5$ %.
2. Posterior de los hiperparámetros: $\mathbb{E}[\mu \mid y] = 1.7$ y $\mathbb{E}[\tau \mid y] = 1.9$.
3. Plaza: dato $6.8 \pm 3.0$; estimación jerárquica $3.1 \pm 2.1$.
4. Puerto: dato $0.3 \pm 1.0$; estimación jerárquica $0.7 \pm 0.9$.
5. Lago: dato $-2.4 \pm 1.8$; estimación jerárquica $-0.3 \pm 1.6$.

:::figura[Diez tiendas: estimaciones jerárquicas y posterior de τ]{componente="HierarchyLab"}
```yaml
modo: jerarquico
grupos:
  - nombre: Centro
    y: 4.1
    s: 2.0
  - nombre: Norte
    y: -1.2
    s: 1.5
  - nombre: Sur
    y: 2.5
    s: 2.5
  - nombre: Plaza
    y: 6.8
    s: 3.0
  - nombre: Puerto
    y: 0.3
    s: 1.0
  - nombre: Valle
    y: 3.9
    s: 2.2
  - nombre: Lago
    y: -2.4
    s: 1.8
  - nombre: Mina
    y: 1.7
    s: 1.2
  - nombre: Bosque
    y: 5.2
    s: 2.8
  - nombre: Río
    y: 2.0
    s: 1.6
eje: cambio en ventas semanales (%)
tauMax: 6
```
:::

## Propiedades

- **Intercambiabilidad.** El supuesto clave es que, antes de ver datos, no hay razón para esperar que un grupo difiera de otro en una dirección concreta. Si la hay (por ejemplo, el tamaño de la tienda), se incluye como predictor del nivel superior.
- **Contracción adaptativa.** El grado de acercamiento a $\mu$ lo deciden los datos a través de $\tau$; ver [[contraccion-jerarquica]].
- **Compromiso entre extremos.** Contiene como casos límite el análisis separado ($\tau \to \infty$) y el agrupado ($\tau = 0$); ver [[agrupamiento-completo-nulo-y-parcial]].
- **Más niveles.** Se pueden anidar: alumnos en escuelas en distritos, mediciones en pacientes en hospitales.
- **Geometría difícil.** La posterior conjunta de $(\theta, \tau)$ tiene forma de embudo cerca de $\tau = 0$, lo que complica el muestreo y motiva parametrizaciones no centradas.

## Errores comunes

- **Usar un prior impropio $1/\tau$ para la desviación entre grupos.** Da una posterior impropia; se usa un prior uniforme acotado o uno débilmente informativo como una media normal positiva.
- **Creer que la jerarquía sesga las estimaciones de forma indebida.** Cada estimación se sesga hacia $\mu$, pero el error cuadrático total baja; es el mismo fenómeno del estimador de James-Stein.
- **Aplicarlo con dos o tres grupos sin prior informativo para $\tau$.** Con pocos grupos, $\tau$ casi no se puede estimar y la posterior depende mucho del prior.

## Conexiones

Extiende el [[modelo-normal-normal]] haciendo que el prior tenga parámetros desconocidos, y se justifica por la [[intercambiabilidad]]. Sus fenómenos centrales son la [[contraccion-jerarquica]] y el [[agrupamiento-completo-nulo-y-parcial|agrupamiento parcial]]. El [[bayes-empirico]] estima $\tau$ por máxima verosimilitud en lugar de darle un prior, y la conexión frecuentista es el [[estimador-de-james-stein]].

## Formulario

:::formula[Modelo jerárquico normal]
$$
y_j \mid \theta_j \sim \mathcal{N}(\theta_j, s_j^2),\qquad \theta_j \mid \mu, \tau \sim \mathcal{N}(\mu, \tau^2)
$$
- $y_j$: estimación del grupo $j$; $s_j$: su error estándar.
- $\theta_j$: efecto verdadero; $\mu$: media común; $\tau$: desviación entre grupos.
:::

:::formula[Distribución marginal de las estimaciones]
$$
y_j \mid \mu, \tau \sim \mathcal{N}(\mu,\ s_j^2 + \tau^2)
$$
- La varianza suma el error de medición y la variación real entre grupos.
:::

:::formula[Media común dado τ]
$$
\mu \mid \tau, y \sim \mathcal{N}\!\left(\frac{\sum_j y_j/(s_j^2 + \tau^2)}{\sum_j 1/(s_j^2 + \tau^2)},\ \frac{1}{\sum_j 1/(s_j^2 + \tau^2)}\right)
$$
- Promedio de las $y_j$ ponderado por precisión, con prior plano para $\mu$.
:::

:::formula[Estimación de cada grupo dado μ y τ]
$$
\mathbb{E}[\theta_j \mid \mu, \tau, y] = (1 - B_j)\,y_j + B_j\,\mu, \qquad B_j = \frac{s_j^2}{s_j^2 + \tau^2}
$$
- $B_j$: factor de contracción del grupo $j$, entre 0 y 1.
:::
