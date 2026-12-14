---
id: priors-no-informativos
titulo: Priors no informativos
titulo_en: Noninformative priors
alias:
  - priors vagos
  - priors objetivos
  - priors planos
modulo: 7
submodulo: '7.1'
orden: 13
nivel: intermedio
prerrequisitos:
  - distribucion-a-priori
  - transformaciones-de-variables-aleatorias
relaciones:
  - tipo: contrasta
    id: priors-debilmente-informativos
  - tipo: relacionado
    id: prior-de-jeffreys
etiquetas:
  - elección del prior
  - prior plano
  - invarianza
  - parametrización
resumen: >
  Priors que intentan aportar la menor información posible para que los datos dominen la posterior. El
  prior plano depende de la escala elegida: lo que es plano en un parámetro no lo es en otro.
formula: 'p(\theta) \propto 1 \quad\Rightarrow\quad p_\phi(\phi) = p_\theta(g^{-1}(\phi))\left|\frac{d g^{-1}(\phi)}{d\phi}\right|'
visualizacion:
  componente: PriorLab
  parametros:
    modo: no-informativo
    exitos: 3
    ensayos: 12
    contexto: Proporción de destinatarios que abren un correo de una campaña nueva; 3 de 12 lo abrieron.
referencias:
  - clave: gelman-bda
    capitulo: '2.8'
  - clave: wasserman
  - clave: murphy
publicado: true
---

## Intuición

Una agencia lanza una campaña de correo y no tiene idea de qué fracción de destinatarios lo abrirá. Una forma de decir "no sé nada" es repartir la creencia por igual entre 0 y 1: un prior uniforme. Parece la elección más neutral posible.

El problema aparece al cambiar de escala. Si en lugar de la proporción $p$ se trabaja con los log-momios $\theta = \log(p/(1-p))$, el mismo prior uniforme se vuelve una campana centrada en 0: afirma que los log-momios cercanos a 0 son mucho más probables que los extremos. Un analista que hubiera elegido "uniforme en los log-momios" habría expresado otra creencia. No hay una única forma de "no saber nada", porque la uniformidad depende del eje que se mida.

Los priors no informativos buscan que los datos dominen la posterior. Con datos suficientes casi cualquier elección razonable da resultados parecidos; con pocos datos, la elección se nota y hay que justificarla.

## Definición

:::definicion[Prior no informativo]
Un prior no informativo es una distribución (o una función no negativa, si es impropia) sobre $\theta$ elegida por un criterio formal que no incorpora conocimiento específico del problema: uniformidad en una parametrización, invarianza ante transformaciones, o máxima información esperada de los datos.
:::

Si $\theta$ tiene densidad $p_\theta$ y $\phi = g(\theta)$ con $g$ monótona y derivable, la densidad inducida es
$$
p_\phi(\phi) = p_\theta\big(g^{-1}(\phi)\big)\left|\frac{d g^{-1}(\phi)}{d\phi}\right|,
$$
donde $g^{-1}$ es la transformación inversa y el valor absoluto de su derivada es el jacobiano. Una densidad constante en $\theta$ deja de ser constante en $\phi$ salvo que $g$ sea lineal.

Para $p \sim \operatorname{U}(0, 1)$ y $\theta = \log(p/(1-p))$, con $p = e^\theta/(1 + e^\theta)$:
$$
p_\theta(\theta) = \frac{e^\theta}{(1 + e^\theta)^2},
$$
la densidad logística estándar, donde $\theta$ son los log-momios y $e$ es la base del logaritmo natural.

## Cómo usar la visualización

El panel izquierdo muestra el prior uniforme sobre $p$ (discontinuo) y la posterior (continua). El derecho muestra exactamente las mismas creencias en la escala de los log-momios $\theta$. La fórmula indica la densidad inducida y la posterior actual.

Experimentos sugeridos:

1. Con 0 correos, compara los paneles: la línea plana de la izquierda es una campana a la derecha, con altura máxima 0.25 en $\theta = 0$.
2. Avanza hasta 12 correos y observa que la posterior $\operatorname{Beta}(4, 10)$ es más simétrica en la escala logit que en la de $p$.
3. Nota que el área bajo cada curva sigue valiendo 1 en ambas escalas: solo cambia el eje.

## Ejemplo

Prior $p \sim \operatorname{U}(0, 1) = \operatorname{Beta}(1, 1)$; abrieron el correo 3 de 12 destinatarios.

1. Posterior: $\operatorname{Beta}(1 + 3,\ 1 + 9) = \operatorname{Beta}(4, 10)$, con media $4/14 = 0.286$ e intervalo al 95 % $[0.091,\ 0.538]$.
2. En la escala logit, el prior uniforme tiene densidad $e^{\theta}/(1+e^\theta)^2$: vale $0.25$ en $\theta = 0$ (es decir, $p = 0.5$) y $0.045$ en $\theta = 3$ ($p = 0.953$).
3. Un prior "uniforme en $\theta$" no se puede normalizar en toda la recta; en la escala de $p$ corresponde a $p^{-1}(1-p)^{-1}$, el prior de Haldane, que con 3 de 12 da la posterior $\operatorname{Beta}(3, 9)$, con media $0.25$.

:::figura[Prior uniforme en p y su forma en los log-momios, con 3 de 12 aperturas]{componente="PriorLab"}
```yaml
modo: no-informativo
exitos: 3
ensayos: 12
```
:::

## Propiedades

- **Dependencia de la parametrización.** "Plano" no es una propiedad invariante: la regla del jacobiano cambia la forma del prior. Por eso se buscan criterios invariantes, como el [[prior-de-jeffreys]].
- **Familias de priors vagos para una proporción.** Uniforme $\operatorname{Beta}(1,1)$, Jeffreys $\operatorname{Beta}(1/2, 1/2)$ y Haldane $\operatorname{Beta}(0, 0)$ (impropio). Con $x$ éxitos en $n$ ensayos dan medias $\frac{x+1}{n+2}$, $\frac{x+1/2}{n+1}$ y $\frac{x}{n}$.
- **Influencia decreciente.** La diferencia entre esas medias es de orden $1/n$: con muchos datos desaparece.
- **Posible impropiedad.** Muchos priors no informativos no integran a 1; la posterior puede existir o no según los datos (ver [[priors-impropios]]).

Con 30 aperturas de 120 la posterior con prior uniforme es casi simétrica también en la escala de $p$: el prior deja de notarse.

:::figura[Con 30 de 120 aperturas la elección de escala del prior casi no importa]{componente="PriorLab"}
```yaml
modo: no-informativo
exitos: 30
ensayos: 120
```
:::

## Errores comunes

- **Creer que el prior uniforme no dice nada.** Dice que $P(p < 0.1) = 0.1$ y que los log-momios cercanos a 0 son los más probables; es una afirmación concreta.
- **Usar priors planos en parámetros sin cota con pocos datos.** Un prior plano en un coeficiente o en una escala puede dar posteriores impropias o con colas absurdas; un prior débilmente informativo suele ser más sensato.
- **Llamar "objetivo" a un análisis por usar un prior plano.** La elección de escala y del criterio de no información también es subjetiva; conviene reportarla y revisar la [[sensibilidad-al-prior]].

## Conexiones

Es un caso particular de [[distribucion-a-priori]] y su comportamiento ante cambios de escala se explica con el [[transformaciones-de-variables-aleatorias]]. El [[prior-de-jeffreys]] y los [[priors-de-referencia]] resuelven la falta de invarianza; los [[priors-debilmente-informativos]] son la alternativa práctica, y los [[priors-impropios]] aparecen con frecuencia al buscar no informar.

## Formulario

:::formula[Densidad inducida por un cambio de variable]
$$
p_\phi(\phi) = p_\theta\big(g^{-1}(\phi)\big)\left|\frac{d g^{-1}(\phi)}{d\phi}\right|
$$
- $\theta$: parámetro original con densidad $p_\theta$.
- $\phi = g(\theta)$: nuevo parámetro, con $g$ monótona y derivable.
- $|d g^{-1}(\phi)/d\phi|$: jacobiano de la transformación inversa.
:::

:::formula[Uniforme en p visto en los log-momios]
$$
p \sim \operatorname{U}(0,1),\ \theta = \log\frac{p}{1-p} \;\Rightarrow\; p_\theta(\theta) = \frac{e^\theta}{(1 + e^\theta)^2}
$$
- $p$: proporción; $\theta$: log-momios.
- La densidad resultante es la logística estándar.
:::

:::formula[Medias posteriores con priors vagos para una proporción]
$$
\frac{x + 1}{n + 2}\ (\text{uniforme}),\qquad \frac{x + 1/2}{n + 1}\ (\text{Jeffreys}),\qquad \frac{x}{n}\ (\text{Haldane})
$$
- $x$: éxitos; $n$: ensayos.
- Haldane solo da una posterior propia si $0 < x < n$.
:::
