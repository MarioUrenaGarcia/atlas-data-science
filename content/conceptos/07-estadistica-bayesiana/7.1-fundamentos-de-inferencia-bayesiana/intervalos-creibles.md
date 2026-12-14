---
id: intervalos-creibles
titulo: Intervalos creíbles
titulo_en: Credible intervals
alias:
  - intervalo de credibilidad
  - intervalo bayesiano
  - intervalo de colas iguales
modulo: 7
submodulo: '7.1'
orden: 22
nivel: intermedio
prerrequisitos:
  - distribucion-posterior
relaciones:
  - tipo: contrasta
    id: intervalo-de-confianza
  - tipo: generaliza
    id: intervalo-de-maxima-densidad-posterior
etiquetas:
  - estimación por intervalo
  - incertidumbre
  - cuantiles posteriores
  - simulación
resumen: >
  Intervalo que contiene al parámetro con una probabilidad posterior dada. El más usado toma los
  cuantiles (1 - nivel)/2 y (1 + nivel)/2 de la posterior.
formula: 'P(\ell \le \theta \le u \mid x) = 1 - \alpha'
visualizacion:
  componente: SummaryLab
  parametros:
    modo: intervalo
    familia: beta
    a: 19
    b: 33
    nivel: 0.95
    eje: proporción de apoyo p
    contexto: Encuesta rápida en una colonia sobre un proyecto de ciclovía; 18 de 50 vecinos lo apoyan y el prior es uniforme.
referencias:
  - clave: gelman-bda
  - clave: wasserman
  - clave: mcelreath
publicado: true
---

## Intuición

En una encuesta rápida, 18 de 50 vecinos apoyan una ciclovía. Con un prior uniforme, la posterior de la proporción de apoyo es $\operatorname{Beta}(19, 33)$. Un intervalo creíble al 95 % responde directamente a la pregunta que todos se hacen: "¿entre qué valores está el apoyo, con probabilidad 0.95?". La respuesta es de 24.1 % a 49.9 %.

Esa frase, que suele decirse por error de un intervalo de confianza, es literalmente correcta para un intervalo creíble, porque en el enfoque bayesiano el parámetro tiene una distribución. El costo es que la afirmación depende del prior elegido.

En la práctica las posteriores casi nunca se integran a mano: se obtienen miles de extracciones por simulación y el intervalo se lee de sus percentiles. La visualización muestra cómo esos percentiles muestrales se acercan al intervalo exacto conforme se acumulan extracciones.

## Definición

:::definicion[Intervalo creíble]
Un intervalo $[\ell, u]$ es un intervalo creíble de nivel $1 - \alpha$ para $\theta$ si
$$
P(\ell \le \theta \le u \mid x) = \int_\ell^u p(\theta \mid x)\,d\theta = 1 - \alpha.
$$
El intervalo de colas iguales toma $\ell = F^{-1}(\alpha/2)$ y $u = F^{-1}(1 - \alpha/2)$, con $F^{-1}$ la función cuantil posterior.
:::

donde $\theta$ es el parámetro; $x$ son los datos; $p(\theta \mid x)$ es la posterior; $1 - \alpha$ es el nivel (por ejemplo, 0.95); $\ell$ y $u$ son los extremos.

Con extracciones $\theta^{(1)}, \dots, \theta^{(m)}$ de la posterior, el intervalo se estima con los cuantiles muestrales de orden $\alpha/2$ y $1 - \alpha/2$.

## Cómo usar la visualización

La curva es la posterior y la zona sombreada el intervalo exacto. Las barras forman el histograma de las extracciones, que llegan de 50 en 50; las líneas ámbar son los cuantiles de las extracciones. El control cambia el nivel y la semilla cambia las extracciones.

Experimentos sugeridos:

1. Avanza y observa que la fracción de extracciones dentro del intervalo se acerca a 0.95.
2. Lleva el nivel a 0.50 y compara: el intervalo se encoge alrededor del centro.
3. Cambia la semilla: con pocas extracciones los cuantiles muestrales cambian mucho; con 2000 casi no.

## Ejemplo

Posterior $\operatorname{Beta}(19, 33)$, con media $19/52 = 0.365$.

1. Nivel 95 %: $\ell = F^{-1}(0.025) = 0.241$ y $u = F^{-1}(0.975) = 0.499$.
2. Interpretación: $P(0.241 \le p \le 0.499 \mid x) = 0.95$.
3. Nivel 90 %: $[0.260,\ 0.477]$, más corto.
4. Con 2000 extracciones de la vista principal, los cuantiles muestrales son $[0.241,\ 0.498]$ y el 94.9 % de las extracciones cae dentro del intervalo exacto; otra semilla da valores ligeramente distintos.

:::figura[Encuesta con 18 de 50: intervalo creíble al 95 % de 0.241 a 0.499]{componente="SummaryLab"}
```yaml
modo: intervalo
familia: beta
a: 19
b: 33
nivel: 0.95
eje: proporción de apoyo p
```
:::

## Propiedades

- **Interpretación directa.** Es una afirmación de probabilidad sobre el parámetro, condicionada a los datos observados.
- **Invarianza del de colas iguales.** Si $g$ es monótona, $[g(\ell), g(u)]$ es el intervalo de colas iguales de $g(\theta)$.
- **No es único.** Cualquier intervalo con probabilidad $1 - \alpha$ es creíble; el de colas iguales y el [[intervalo-de-maxima-densidad-posterior|de máxima densidad]] son las elecciones habituales.
- **Cobertura frecuentista aproximada.** Con priors razonables y muchos datos, los intervalos creíbles tienen cobertura cercana a $1 - \alpha$ (teorema de Bernstein-von Mises).
- **Error de Monte Carlo.** Con $m$ extracciones el error de un cuantil es de orden $1/\sqrt{m}$; las colas extremas necesitan más extracciones.

## Errores comunes

- **Darle la interpretación de un intervalo de confianza.** El intervalo creíble no promete cobertura en repeticiones del experimento; promete probabilidad posterior dado el prior y el modelo.
- **Ignorar el prior.** Con pocos datos, otro prior razonable puede mover el intervalo; conviene revisar la sensibilidad.
- **Reportar intervalos al 95 % con pocas extracciones.** Con 100 extracciones, los extremos se estiman con apenas 2 o 3 valores en cada cola.

## Conexiones

Contrasta con el [[intervalo-de-confianza]] frecuentista y se calcula sobre la [[distribucion-posterior]]. El [[intervalo-de-maxima-densidad-posterior]] es la alternativa más corta. Junto con la [[media-y-mediana-posteriores]] forma el resumen estándar de una posterior.

## Formulario

:::formula[Intervalo creíble]
$$
P(\ell \le \theta \le u \mid x) = 1 - \alpha
$$
- $\ell, u$: extremos; $1 - \alpha$: nivel.
- $x$: datos observados.
:::

:::formula[Colas iguales]
$$
\ell = F^{-1}_{\theta \mid x}\!\left(\frac{\alpha}{2}\right), \qquad u = F^{-1}_{\theta \mid x}\!\left(1 - \frac{\alpha}{2}\right)
$$
- $F^{-1}_{\theta \mid x}$: función cuantil de la posterior.
:::

:::formula[Estimación por simulación]
$$
\hat{\ell} = \theta_{(\lceil m\alpha/2 \rceil)}, \qquad \hat{u} = \theta_{(\lceil m(1 - \alpha/2) \rceil)}
$$
- $\theta_{(k)}$: $k$-ésima extracción ordenada de menor a mayor.
- $m$: número de extracciones; $\lceil \cdot \rceil$: entero superior.
:::
