---
id: modelo-beta-binomial
titulo: Modelo beta-binomial
titulo_en: Beta-binomial model
alias:
  - modelo beta-Bernoulli
  - prior beta con verosimilitud binomial
modulo: 7
submodulo: '7.1'
orden: 7
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
relaciones:
  - tipo: relacionado
    id: distribucion-beta-binomial
  - tipo: caso-particular
    id: modelo-dirichlet-multinomial
etiquetas:
  - modelos conjugados
  - proporciones
  - distribución beta
  - control de calidad
resumen: >
  Modelo bayesiano para una proporción: prior beta y datos binomiales. La posterior vuelve a ser beta y
  se obtiene sumando los éxitos a a y los fracasos a b.
formula: 'p \mid x \sim \operatorname{Beta}(a + x,\ b + n - x)'
visualizacion:
  componente: ConjugateLab
  parametros:
    modo: beta-binomial
    a: 2
    b: 18
    datos: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]
    contexto: Inspección de piezas de una línea nueva; el historial de líneas parecidas sugiere cerca de 10 % de defectos.
referencias:
  - clave: gelman-bda
    capitulo: '2.4'
  - clave: blitzstein-hwang
  - clave: bishop
publicado: true
---

## Intuición

Una planta arranca una línea de producción nueva. Las líneas parecidas han tenido alrededor de 10 % de piezas defectuosas, aunque con variaciones de una a otra. Esa experiencia equivale, en peso, a haber inspeccionado unas 20 piezas con 2 defectuosas.

Al inspeccionar la línea nueva, cada pieza defectuosa se suma al conteo de defectuosas y cada pieza buena al de buenas. La creencia sobre la tasa de defectos se resume siempre con dos números: "defectuosas acumuladas" y "buenas acumuladas", contando las ficticias del prior y las reales. No hace falta integrar nada: la actualización es una suma.

Esto funciona porque la distribución beta tiene la misma forma, $p^{\text{algo}}(1-p)^{\text{algo}}$, que la verosimilitud binomial. Al multiplicarlas, los exponentes se suman y el resultado sigue siendo una beta. Los parámetros $a$ y $b$ del prior se interpretan como éxitos y fracasos previos, y su suma $a + b$ como el tamaño de muestra que vale la información previa.

## Definición

:::definicion[Modelo beta-binomial]
Sea $p \in (0, 1)$ la probabilidad de éxito. El modelo es
$$
p \sim \operatorname{Beta}(a, b), \qquad X \mid p \sim \operatorname{Binomial}(n, p),
$$
con $a > 0$ y $b > 0$. Observado $X = x$, la posterior es
$$
p \mid x \sim \operatorname{Beta}(a + x,\ b + n - x).
$$
:::

donde $p$ es la probabilidad de éxito desconocida (aquí, de pieza defectuosa); $a$ y $b$ son los parámetros del prior; $n$ es el número de ensayos; $x$ es el número de éxitos observados y $n - x$ el de fracasos.

La cuenta es directa: la posterior es proporcional a $p^{a-1}(1-p)^{b-1} \cdot p^{x}(1-p)^{n-x} = p^{a+x-1}(1-p)^{b+n-x-1}$, que es el núcleo de una $\operatorname{Beta}(a+x,\ b+n-x)$. El mismo resultado vale si los datos llegan como ensayos de Bernoulli uno a uno, porque la verosimilitud solo depende de $x$ y $n$.

## Cómo usar la visualización

Arriba se ven las piezas que salen de inspección; la defectuosa lleva una marca. Abajo están el prior (gris discontinuo), la verosimilitud normalizada de las piezas vistas (ámbar discontinuo) y la posterior (relleno con el intervalo creíble al 95 %). La línea de la fórmula muestra la suma de los conteos en cada paso.

Experimentos sugeridos:

1. Avanza pieza por pieza y observa que una pieza defectuosa mueve la posterior a la derecha mucho más que una buena a la izquierda: con tasas bajas, un defecto es información escasa y valiosa.
2. Ve al final: la posterior Beta(6, 34) queda entre el prior (media 0.10) y los datos (0.20).
3. En la segunda figura el prior es Beta(1, 1); compara cuánto más se acerca la posterior a la verosimilitud.

## Ejemplo

Prior $\operatorname{Beta}(2, 18)$: media $2/20 = 0.10$ e intervalo central al 95 % $[0.013,\ 0.260]$.

Se inspeccionan $n = 20$ piezas y $x = 4$ salen defectuosas.

1. Posterior: $\operatorname{Beta}(2 + 4,\ 18 + 16) = \operatorname{Beta}(6, 34)$.
2. Media posterior: $6/40 = 0.15$, el promedio ponderado $\tfrac{20}{40}(0.10) + \tfrac{20}{40}(0.20)$, porque prior y datos valen 20 piezas cada uno.
3. Intervalo creíble al 95 %: $[0.059,\ 0.274]$.
4. $P(p > 0.15 \mid x) = 0.459$, frente a $0.198$ a priori.

:::figura[Las 20 piezas con prior Beta(2, 18): posterior Beta(6, 34)]{componente="ConjugateLab"}
```yaml
modo: beta-binomial
a: 2
b: 18
datos: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]
```
:::

## Propiedades

- **Conjugación.** La familia beta es cerrada bajo esta actualización: cualquier número de datos deja la posterior en la misma familia.
- **Media como promedio ponderado.** $\mathbb{E}[p \mid x] = \dfrac{a + b}{a + b + n}\cdot\dfrac{a}{a+b} + \dfrac{n}{a + b + n}\cdot\dfrac{x}{n}$. El peso de los datos, $n/(a+b+n)$, tiende a 1 cuando $n$ crece.
- **Orden irrelevante.** Solo importan $x$ y $n$; procesar los datos de uno en uno o todos juntos da la misma posterior.
- **Predictiva.** La probabilidad de que la siguiente pieza sea defectuosa es la media posterior, $6/40 = 0.15$, y el número de defectuosas en $m$ piezas futuras sigue una [[distribucion-beta-binomial|distribución beta-binomial]].

Con el prior plano $\operatorname{Beta}(1, 1)$ y los mismos datos, la posterior es $\operatorname{Beta}(5, 17)$, con media $0.227$ e intervalo $[0.082,\ 0.419]$: más cerca de los datos y más ancha.

:::figura[Mismos datos con prior plano Beta(1, 1): posterior Beta(5, 17)]{componente="ConjugateLab"}
```yaml
modo: beta-binomial
a: 1
b: 1
datos: [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0]
```
:::

## Errores comunes

- **Confundir el modelo con la distribución beta-binomial.** El modelo es el par prior beta y verosimilitud binomial; la distribución beta-binomial es la ley marginal (predictiva) del conteo $X$ cuando $p$ se integra.
- **Interpretar $a$ y $b$ como conteos exactos.** Son pseudoconteos: el prior $\operatorname{Beta}(a, b)$ equivale a $a$ éxitos y $b$ fracasos solo en cuanto a la actualización; la beta uniforme $\operatorname{Beta}(1,1)$ no "vio" un éxito y un fracaso reales.
- **Suponer ensayos independientes cuando no lo son.** Si las piezas salen en lotes con defectos agrupados, la verosimilitud binomial subestima la variabilidad y la posterior resulta demasiado angosta.

## Conexiones

Es el ejemplo central de los [[priors-conjugados]] y el caso de dos categorías del [[modelo-dirichlet-multinomial]]. Usa la [[distribucion-beta]] como prior y la [[distribucion-binomial]] como verosimilitud, y su predictiva es la [[distribucion-beta-binomial]]. Su posterior es un caso concreto de la [[distribucion-posterior]] y se puede construir por [[actualizacion-secuencial]]. El análogo para conteos sin tope es el [[modelo-gamma-poisson]].

## Formulario

:::formula[Modelo y posterior beta-binomial]
$$
p \sim \operatorname{Beta}(a, b),\quad X \mid p \sim \operatorname{Binomial}(n, p) \;\Rightarrow\; p \mid x \sim \operatorname{Beta}(a + x,\ b + n - x)
$$
- $p$: probabilidad de éxito desconocida.
- $a, b > 0$: parámetros del prior, pseudoconteos de éxitos y fracasos.
- $n$: número de ensayos; $x$: éxitos observados; $n - x$: fracasos.
:::

:::formula[Media posterior como promedio ponderado]
$$
\mathbb{E}[p \mid x] = \frac{a + x}{a + b + n} = \frac{a + b}{a + b + n}\cdot\frac{a}{a + b} + \frac{n}{a + b + n}\cdot\frac{x}{n}
$$
- $a/(a+b)$: media a priori.
- $x/n$: proporción observada.
- $n/(a+b+n)$: peso de los datos.
:::

:::formula[Varianza posterior]
$$
\operatorname{Var}(p \mid x) = \frac{(a + x)(b + n - x)}{(a + b + n)^2 (a + b + n + 1)}
$$
- $a + x$, $b + n - x$: parámetros de la posterior.
- $a + b + n$: concentración total.
:::

:::formula[Probabilidad predictiva de un éxito]
$$
P(X_{n+1} = 1 \mid x) = \frac{a + x}{a + b + n}
$$
- $X_{n+1}$: resultado del siguiente ensayo, 1 si es éxito.
- Coincide con la media posterior de $p$.
:::
