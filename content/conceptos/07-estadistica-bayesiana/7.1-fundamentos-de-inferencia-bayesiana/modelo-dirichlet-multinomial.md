---
id: modelo-dirichlet-multinomial
titulo: Modelo Dirichlet-multinomial
titulo_en: Dirichlet-multinomial model
alias:
  - prior de Dirichlet para proporciones
  - modelo Dirichlet-categórico
modulo: 7
submodulo: '7.1'
orden: 10
nivel: intermedio
prerrequisitos:
  - modelo-beta-binomial
  - distribucion-de-dirichlet
  - distribucion-multinomial
relaciones:
  - tipo: generaliza
    id: modelo-beta-binomial
etiquetas:
  - modelos conjugados
  - datos categóricos
  - proporciones
  - distribución de Dirichlet
resumen: >
  Modelo para las probabilidades de varias categorías: prior de Dirichlet y conteos multinomiales. La
  posterior es Dirichlet y se obtiene sumando a cada concentración el conteo de su categoría.
formula: '\boldsymbol{\pi} \mid \mathbf{n} \sim \operatorname{Dir}(\alpha_1 + n_1, \dots, \alpha_K + n_K)'
visualizacion:
  componente: ConjugateLab
  parametros:
    modo: dirichlet
    alphas: [2, 2, 2]
    categorias: [CH, M, G]
    datos: [1, 0, 1, 2, 1, 1, 2, 0, 1, 2, 1, 1, 0, 2, 1, 1, 2, 1, 0, 1, 2, 1, 1, 0, 2, 1, 2, 1, 0, 1]
    contexto: Tallas de las primeras 30 camisas vendidas de un modelo nuevo, para decidir el surtido.
referencias:
  - clave: gelman-bda
    capitulo: '3.4'
  - clave: bishop
    capitulo: '2.2'
  - clave: murphy
publicado: true
---

## Intuición

Una tienda lanza un modelo de camisa en tallas chica (CH), mediana (M) y grande (G) y quiere saber qué fracción del surtido pedir de cada una. Sin información, supone que las tres tallas son igual de probables, con la firmeza de quien hubiera visto 2 ventas de cada una.

Cada venta suma 1 al conteo de su talla. La creencia sobre las tres proporciones se resume en tres números, uno por talla, y la proporción estimada de cada talla es su conteo acumulado entre el total. Es el modelo beta-binomial con más de dos categorías: en lugar de "defectuosa o buena" hay $K$ resultados posibles.

Las tres proporciones suman 1, así que no se mueven por separado: si las ventas de talla mediana suben, la creencia sobre las otras dos baja. La distribución de Dirichlet describe esa dependencia y su forma coincide con la de la verosimilitud multinomial, por lo que la posterior sigue siendo Dirichlet.

## Definición

:::definicion[Modelo Dirichlet-multinomial]
Sea $\boldsymbol{\pi} = (\pi_1, \dots, \pi_K)$ con $\pi_j \geq 0$ y $\sum_j \pi_j = 1$. El modelo es
$$
\boldsymbol{\pi} \sim \operatorname{Dir}(\alpha_1, \dots, \alpha_K), \qquad \mathbf{N} \mid \boldsymbol{\pi} \sim \operatorname{Multinomial}(n, \boldsymbol{\pi}),
$$
con $\alpha_j > 0$. Observados los conteos $\mathbf{n} = (n_1, \dots, n_K)$, la posterior es
$$
\boldsymbol{\pi} \mid \mathbf{n} \sim \operatorname{Dir}(\alpha_1 + n_1, \dots, \alpha_K + n_K).
$$
:::

donde $\pi_j$ es la probabilidad de la categoría $j$; $K$ es el número de categorías; $\alpha_j$ es la concentración a priori de la categoría $j$ (un pseudoconteo); $n_j$ es el número de observaciones en la categoría $j$ y $n = \sum_j n_j$.

La marginal de cada componente es una beta: $\pi_j \mid \mathbf{n} \sim \operatorname{Beta}(\alpha_j + n_j,\ \alpha_0 + n - \alpha_j - n_j)$, con $\alpha_0 = \sum_j \alpha_j$.

## Cómo usar la visualización

Arriba pasan las camisas vendidas, con el color de su talla. Abajo se dibuja la densidad posterior marginal de la proporción de cada talla, con su media marcada. La fórmula suma el vector de conteos al de concentraciones.

Experimentos sugeridos:

1. Avanza las primeras ventas y observa que cuando se vende una M su curva se mueve a la derecha y las de CH y G a la izquierda.
2. Ve al final: la curva de M queda centrada en 0.5 y las de CH y G se traslapan.
3. En la figura de propiedades el prior es $\operatorname{Dir}(20, 20, 20)$; compara cuánto menos se separan las curvas.

## Ejemplo

Prior $\operatorname{Dir}(2, 2, 2)$, con medias $1/3$ para cada talla.

En 30 ventas hubo $n_{CH} = 6$, $n_M = 16$ y $n_G = 8$.

1. Posterior: $\operatorname{Dir}(2 + 6,\ 2 + 16,\ 2 + 8) = \operatorname{Dir}(8, 18, 10)$, con $\alpha_0 + n = 36$.
2. Medias posteriores: $8/36 = 0.222$, $18/36 = 0.500$ y $10/36 = 0.278$.
3. Marginal de M: $\operatorname{Beta}(18, 18)$, con intervalo al 95 % $[0.340,\ 0.660]$.
4. Marginales de CH y G: intervalos $[0.104,\ 0.369]$ y $[0.146,\ 0.433]$.
5. Probabilidad predictiva de que la venta 31 sea talla M: $18/36 = 0.5$.

:::figura[Treinta ventas con prior Dir(2, 2, 2): posterior Dir(8, 18, 10)]{componente="ConjugateLab"}
```yaml
modo: dirichlet
alphas: [2, 2, 2]
categorias: [CH, M, G]
datos: [1, 0, 1, 2, 1, 1, 2, 0, 1, 2, 1, 1, 0, 2, 1, 1, 2, 1, 0, 1, 2, 1, 1, 0, 2, 1, 2, 1, 0, 1]
```
:::

## Propiedades

- **Conjugación.** La familia de Dirichlet es cerrada bajo conteos multinomiales o categóricos.
- **Caso $K = 2$.** Con dos categorías se recupera el [[modelo-beta-binomial]].
- **Agregación.** Sumar categorías suma concentraciones: $(\pi_1 + \pi_2, \pi_3) \sim \operatorname{Dir}(\alpha_1 + \alpha_2, \alpha_3)$.
- **Covarianza negativa.** $\operatorname{Cov}(\pi_i, \pi_j) = -\dfrac{\alpha_i\alpha_j}{\alpha_0^2(\alpha_0 + 1)}$ para $i \neq j$: las proporciones compiten.
- **Suavizado aditivo.** La media posterior $(n_j + \alpha_j)/(n + \alpha_0)$ es el suavizado de Laplace cuando todos los $\alpha_j = 1$: ninguna categoría queda con probabilidad cero.

Con un prior firme, $\operatorname{Dir}(20, 20, 20)$, los mismos datos dan $\operatorname{Dir}(26, 36, 28)$, con medias $0.289$, $0.400$ y $0.311$.

:::figura[Prior firme Dir(20, 20, 20): las proporciones se quedan cerca de 1/3]{componente="ConjugateLab"}
```yaml
modo: dirichlet
alphas: [20, 20, 20]
categorias: [CH, M, G]
datos: [1, 0, 1, 2, 1, 1, 2, 0, 1, 2, 1, 1, 0, 2, 1, 1, 2, 1, 0, 1, 2, 1, 1, 0, 2, 1, 2, 1, 0, 1]
```
:::

## Errores comunes

- **Tratar las proporciones como independientes.** Actualizar cada talla con su propio modelo beta-binomial da las mismas marginales, pero ignora que suman 1 y que están correlacionadas negativamente.
- **Pensar que $\alpha_j < 1$ es un prior "vacío".** Con concentraciones menores que 1 la Dirichlet empuja la masa hacia las esquinas: favorece que pocas categorías dominen.
- **Usar la proporción observada para predecir con pocos datos.** Si una talla no ha aparecido, la proporción observada es 0; la media posterior le da $\alpha_j/(n + \alpha_0) > 0$.

## Conexiones

Generaliza el [[modelo-beta-binomial]] a $K$ categorías. Combina la [[distribucion-de-dirichlet]] con la [[distribucion-multinomial]] o la [[distribucion-categorica]]. Es uno de los [[priors-conjugados]] estándar y la base de los modelos de temas y de los procesos de Dirichlet de la estadística bayesiana no paramétrica.

## Formulario

:::formula[Modelo y posterior Dirichlet-multinomial]
$$
\boldsymbol{\pi} \sim \operatorname{Dir}(\boldsymbol{\alpha}),\ \mathbf{N} \mid \boldsymbol{\pi} \sim \operatorname{Mult}(n, \boldsymbol{\pi}) \;\Rightarrow\; \boldsymbol{\pi} \mid \mathbf{n} \sim \operatorname{Dir}(\boldsymbol{\alpha} + \mathbf{n})
$$
- $\boldsymbol{\pi}$: vector de probabilidades de las $K$ categorías, que suman 1.
- $\boldsymbol{\alpha} = (\alpha_1, \dots, \alpha_K)$: concentraciones del prior.
- $\mathbf{n} = (n_1, \dots, n_K)$: conteos observados; $n$: total.
:::

:::formula[Media posterior de cada categoría]
$$
\mathbb{E}[\pi_j \mid \mathbf{n}] = \frac{\alpha_j + n_j}{\alpha_0 + n}, \qquad \alpha_0 = \sum_{j=1}^K \alpha_j
$$
- $\alpha_j + n_j$: concentración posterior de la categoría $j$.
- $\alpha_0 + n$: concentración total posterior.
:::

:::formula[Marginal de una componente]
$$
\pi_j \mid \mathbf{n} \sim \operatorname{Beta}(\alpha_j + n_j,\ \alpha_0 + n - \alpha_j - n_j)
$$
- El segundo parámetro reúne las concentraciones de todas las demás categorías.
:::

:::formula[Covarianza entre componentes]
$$
\operatorname{Cov}(\pi_i, \pi_j) = -\frac{\alpha_i \alpha_j}{\alpha_0^2 (\alpha_0 + 1)}, \quad i \neq j
$$
- $\alpha_i, \alpha_j$: concentraciones de las dos categorías.
- $\alpha_0$: suma de concentraciones.
:::
