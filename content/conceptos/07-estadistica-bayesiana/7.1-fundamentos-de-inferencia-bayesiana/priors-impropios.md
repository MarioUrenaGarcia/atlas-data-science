---
id: priors-impropios
titulo: Priors impropios
titulo_en: Improper priors
alias:
  - prior impropio
  - prior no normalizable
modulo: 7
submodulo: '7.1'
orden: 16
nivel: avanzado
prerrequisitos:
  - priors-no-informativos
  - evidencia-o-verosimilitud-marginal
relaciones:
  - tipo: relacionado
    id: prior-de-jeffreys
  - tipo: contrasta
    id: priors-debilmente-informativos
etiquetas:
  - elección del prior
  - posterior propia
  - integrabilidad
  - prior plano
resumen: >
  Funciones no negativas que se usan como prior aunque su integral sea infinita. Son válidas solo si el
  producto con la verosimilitud tiene integral finita, lo que depende de los datos.
formula: '\int p(\theta)\,d\theta = \infty, \qquad \int p(x \mid \theta)\,p(\theta)\,d\theta < \infty'
visualizacion:
  componente: PriorLab
  parametros:
    modo: impropio
    exitos: [8, 6]
    ensayos: 8
    contexto: Dos lotes de 8 válvulas en una prueba de presión; en uno pasaron las 8 y en el otro 6.
referencias:
  - clave: gelman-bda
    capitulo: '2.8'
  - clave: wasserman
  - clave: degroot
publicado: true
---

## Intuición

Para expresar "cualquier valor de los log-momios es igual de plausible" se usa una densidad constante en toda la recta. Pero una constante positiva sobre una recta infinita encierra un área infinita: no es una distribución de probabilidad. Aun así se usa como prior, porque lo que importa es la posterior, y esta puede tener área finita.

Una planta prueba válvulas en dos lotes de 8. En un lote pasan 6 y fallan 2; la verosimilitud baja hacia ambos extremos y, multiplicada por la constante, encierra un área finita: hay posterior. En el otro lote pasan las 8; la verosimilitud nunca baja hacia la derecha y el área crece sin límite al ensanchar la ventana: no hay posterior, aunque las cuentas parezcan normales.

Los priors impropios son cómodos, pero obligan a verificar en cada análisis que la posterior sea propia. Un programa de muestreo puede producir números aunque la posterior no exista.

## Definición

:::definicion[Prior impropio]
Una función $p(\theta) \geq 0$ es un prior impropio si $\int_\Theta p(\theta)\,d\theta = \infty$. Se usa formalmente en la regla de Bayes
$$
p(\theta \mid x) = \frac{p(x \mid \theta)\,p(\theta)}{\int_\Theta p(x \mid \theta')\,p(\theta')\,d\theta'},
$$
lo cual solo define una distribución si el denominador es finito y positivo. En ese caso se dice que la posterior es propia.
:::

donde $\theta$ es el parámetro con espacio $\Theta$; $p(x \mid \theta)$ es la verosimilitud; $\theta'$ es la variable de integración.

Para los log-momios $\theta$ con prior plano $p(\theta) \propto 1$ y $x$ éxitos en $n$ ensayos,
$$
\int_{-\infty}^{\infty} \sigma(\theta)^{x}(1 - \sigma(\theta))^{n - x}\,d\theta = B(x,\ n - x),
$$
finita si y solo si $0 < x < n$, donde $\sigma$ es la función logística y $B(a, b)$ es la función beta.

## Cómo usar la visualización

El panel izquierdo muestra la posterior sin normalizar de cada lote (prior plano por verosimilitud) y una franja que es la ventana $[-L, L]$. El derecho muestra el área encerrada en la ventana a medida que $L$ crece. La animación ensancha la ventana paso a paso.

Experimentos sugeridos:

1. Avanza la ventana y observa que el área del lote con 6 de 8 se detiene en 0.024.
2. Observa que el área del lote con 8 de 8 crece casi en línea recta: cada unidad de $L$ añade casi 1.
3. Compara con la ficha de priors débilmente informativos, donde un prior normal vuelve finita esta misma área.

## Ejemplo

Prior plano en los log-momios $\theta$; lotes con 6 de 8 y 8 de 8.

1. Lote con 6 de 8: el área total es $B(6, 2) = \dfrac{5!\,1!}{7!} = \dfrac{1}{42} = 0.024$. La posterior es propia y, en la escala de $p$, es $\operatorname{Beta}(6, 2)$, con mediana $0.772$.
2. Lote con 8 de 8: para $\theta$ grande, $\sigma(\theta)^8 \to 1$, así que el área en $[-L, L]$ crece como $L$. Con $L = 12.5$ el área ya es $9.907$ y no deja de crecer.
3. En la escala de $p$, el prior plano en $\theta$ es $p^{-1}(1-p)^{-1}$ (Haldane); con 8 de 8 daría la "posterior" $\operatorname{Beta}(8, 0)$, que no existe.

:::figura[Ventana creciente: el área converge con 6 de 8 y crece sin cota con 8 de 8]{componente="PriorLab"}
```yaml
modo: impropio
exitos: [8, 6]
ensayos: 8
```
:::

## Propiedades

- **Ejemplos frecuentes.** $p(\mu) \propto 1$ para una media, $p(\sigma) \propto 1/\sigma$ para una escala, $p(\lambda) \propto \lambda^{-1/2}$ para una tasa de Poisson, Haldane $p^{-1}(1-p)^{-1}$ para una proporción.
- **Posterior propia con pocos datos.** Para la media normal con $p(\mu) \propto 1$, basta un dato; para $(\mu, \sigma)$ con $1/\sigma$, bastan dos datos distintos.
- **Límites de priors propios.** Muchos son límites de priors propios cada vez más difusos; la posterior propia es el límite de las posteriores correspondientes.
- **Evidencia indefinida.** Como el prior solo está definido salvo una constante arbitraria, la evidencia $p(x)$ también lo está, y los factores de Bayes con priors impropios no tienen sentido.
- **Predictiva previa indefinida.** No se pueden simular datos del prior: no hay una distribución de la cual muestrear.

## Errores comunes

- **Suponer que la posterior siempre existe.** Depende de los datos: con 8 de 8 y prior plano en los log-momios no existe.
- **Confiar en la salida de un muestreador.** Un algoritmo de cadenas de Markov Monte Carlo (MCMC) con posterior impropia puede producir trazas que derivan sin fin, y resúmenes que parecen razonables si la cadena es corta.
- **Comparar modelos con factores de Bayes usando priors impropios.** La constante arbitraria del prior entra en la evidencia y hace el factor arbitrario.

## Conexiones

Aparecen al construir [[priors-no-informativos]], incluido el [[prior-de-jeffreys]] para escalas y tasas. Su validez se decide con la [[evidencia-o-verosimilitud-marginal|evidencia]], que debe ser finita. Los [[priors-debilmente-informativos]] son la alternativa propia que evita estos problemas.

## Formulario

:::formula[Prior impropio y posterior propia]
$$
\int_\Theta p(\theta)\,d\theta = \infty, \qquad 0 < \int_\Theta p(x \mid \theta)\,p(\theta)\,d\theta < \infty
$$
- $p(\theta)$: prior impropio, no negativo.
- $p(x \mid \theta)$: verosimilitud de los datos $x$.
:::

:::formula[Prior plano en los log-momios]
$$
\int_{-\infty}^{\infty} \sigma(\theta)^{x}\,(1 - \sigma(\theta))^{n - x}\,d\theta = B(x,\ n - x)
$$
- $\sigma(\theta) = 1/(1 + e^{-\theta})$: función logística.
- $B(a, b) = \Gamma(a)\Gamma(b)/\Gamma(a + b)$: función beta, finita solo si $a > 0$ y $b > 0$.
- $x$: éxitos; $n$: ensayos.
:::

:::formula[Equivalente en la escala de la proporción]
$$
p(\theta) \propto 1 \;\Longleftrightarrow\; p(p) \propto \frac{1}{p(1 - p)}
$$
- $p$: proporción; $\theta = \log(p/(1-p))$.
- El prior resultante en $p$ es el de Haldane.
:::
