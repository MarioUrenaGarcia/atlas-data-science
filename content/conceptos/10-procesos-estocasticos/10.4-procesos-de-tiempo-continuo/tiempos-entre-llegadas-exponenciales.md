---
id: tiempos-entre-llegadas-exponenciales
titulo: Tiempos entre llegadas exponenciales
titulo_en: Exponential interarrival times
alias:
  - tiempos entre eventos
  - caracterización exponencial del proceso de Poisson
modulo: 10
submodulo: '10.4'
orden: 2
nivel: intermedio
prerrequisitos:
  - proceso-de-poisson
  - propiedad-de-perdida-de-memoria
etiquetas:
  - proceso de Poisson
  - distribución exponencial
  - pérdida de memoria
  - tiempos de espera
resumen: >
  En un proceso de Poisson con tasa λ, los tiempos entre llegadas consecutivas son independientes con
  distribución exponencial de media 1/λ; recíprocamente, esa propiedad define al proceso.
formula: 'T_1, T_2, \dots \overset{\text{iid}}{\sim} \operatorname{Exp}(\lambda), \qquad S_n = T_1 + \cdots + T_n \sim \operatorname{Gamma}(n, \lambda)'
visualizacion:
  componente: PointProcessTimeline
  parametros:
    modo: entre-llegadas
    tasa: 1
    espera: 0.5
    llegadas: 600
referencias:
  - clave: ross-procesos
  - clave: blitzstein-hwang
publicado: true
---

## Intuición

Un centro de datos registra las fallas de sus servidores: en promedio ocurre una cada dos días. Si las fallas forman un proceso de Poisson, el tiempo entre una falla y la siguiente no tiene un valor típico rígido: muchas veces es corto, a veces es largo, y su distribución es exponencial.

Lo más llamativo es la falta de memoria. Si ya pasó un día sin fallas, el tiempo que falta para la próxima tiene exactamente la misma distribución que si se acabara de reparar la última. El reloj no "se carga" con el tiempo transcurrido. Esto no es una curiosidad de la exponencial: es la traducción directa de que los incrementos del proceso de Poisson son independientes del pasado.

La relación funciona en ambos sentidos. Si se generan tiempos de espera exponenciales independientes y se van sumando, los instantes resultantes forman un proceso de Poisson. Por eso esta caracterización es la forma estándar de simular el proceso.

## Definición

:::teorema[Tiempos entre llegadas]
Sea $\{N(t)\}$ un proceso de Poisson con tasa $\lambda$ y sean $S_1 < S_2 < \cdots$ los instantes de llegada, con $S_0 = 0$. Los tiempos entre llegadas $T_n = S_n - S_{n-1}$ son independientes e idénticamente distribuidos con
$$
P(T_n > t) = e^{-\lambda t}, \qquad f_{T}(t) = \lambda e^{-\lambda t}, \quad t \ge 0.
$$
Recíprocamente, si $T_1, T_2, \dots$ son independientes $\operatorname{Exp}(\lambda)$, el proceso $N(t) = \max\{n : T_1 + \cdots + T_n \le t\}$ es de Poisson con tasa $\lambda$.
:::

El instante de la llegada $n$ es $S_n = T_1 + \cdots + T_n \sim \operatorname{Gamma}(n, \lambda)$ (Erlang), y la pérdida de memoria se escribe $P(T > s + t \mid T > s) = P(T > t)$.

:::nota[Qué significa cada símbolo]
- $N(t)$: número de llegadas hasta $t$.
- $\lambda$: tasa de llegadas.
- $S_n$: instante de la llegada $n$.
- $T_n$: tiempo entre la llegada $n - 1$ y la $n$.
- $f_T$: densidad del tiempo entre llegadas.
- $\operatorname{Exp}(\lambda)$: exponencial con tasa $\lambda$ y media $1/\lambda$.
- $\operatorname{Gamma}(n, \lambda)$: suma de $n$ exponenciales independientes.
- $s$: tiempo ya esperado; $t$: tiempo adicional.
:::

## Cómo usar la visualización

La corriente de llegadas se muestra ventana por ventana; cada tiempo entre llegadas completo se pinta en la línea y se agrega al histograma, que se compara con la densidad $\lambda e^{-\lambda t}$. Con un tiempo de espera $s > 0$, un segundo histograma conserva solo los tiempos mayores que $s$ y muestra su exceso sobre $s$, que tiene la misma ley exponencial.

Los controles fijan la tasa $\lambda$ y el tiempo ya esperado $s$.

Experimentos sugeridos:

- Observa que el histograma es más alto cerca de 0: los tiempos cortos son los más frecuentes.
- Sube $s$ a 1.5 y verifica que el histograma del exceso tiene la misma forma que el original y la misma media $1/\lambda$.

## Ejemplo

Las fallas de un servidor siguen un proceso de Poisson con $\lambda = 0.5$ por día.

1. Tiempo medio entre fallas: $1/\lambda = 2$ días.
2. Probabilidad de pasar más de 3 días sin fallas: $e^{-0.5 \cdot 3} = e^{-1.5} = 0.223$.
3. Si ya pasó 1 día sin fallas, la probabilidad de 3 días más sin fallas sigue siendo $0.223$: pérdida de memoria.
4. Tiempo hasta la tercera falla: $S_3 \sim \operatorname{Gamma}(3, 0.5)$, con media $3/0.5 = 6$ días y desviación $\sqrt{3}/0.5 = 3.46$ días.
5. Probabilidad de que la primera falla ocurra en el primer día: $1 - e^{-0.5} = 0.393$.

:::figura[El ejemplo del servidor: tasa 0.5 por día; los tiempos entre fallas mayores que s = 1 día tienen un exceso con la misma ley exponencial de media 2.]{componente="PointProcessTimeline"}
```yaml
modo: entre-llegadas
tasa: 0.5
espera: 1
llegadas: 1000
```
:::

## Propiedades

- **Media y varianza.** $\mathbb{E}[T] = 1/\lambda$ y $\operatorname{Var}(T) = 1/\lambda^2$; el coeficiente de variación es 1.
- **Pérdida de memoria.** La exponencial es la única distribución continua con $P(T > s + t \mid T > s) = P(T > t)$.
- **Tiempos de llegada.** $S_n \sim \operatorname{Gamma}(n, \lambda)$, con media $n/\lambda$.
- **Mínimo de exponenciales.** El mínimo de exponenciales independientes con tasas $\lambda_i$ es exponencial con tasa $\sum_i \lambda_i$.
- **Simulación.** Con $U$ uniforme en $(0, 1)$, $T = -\log(U)/\lambda$ es $\operatorname{Exp}(\lambda)$.

:::figura[Propiedad de media y varianza: con tasa 2 los tiempos entre llegadas promedian 0.5 y casi todos son menores que 2.]{componente="PointProcessTimeline"}
```yaml
modo: entre-llegadas
tasa: 2
espera: 0
llegadas: 1500
```
:::

## Errores comunes

- **Creer que después de una espera larga la llegada "está por ocurrir".** Por la pérdida de memoria, la espera restante tiene la misma ley que al principio.
- **Pensar que la espera más probable es la media.** La densidad exponencial es máxima en 0; los tiempos cortos son los más frecuentes.
- **Aplicar la exponencial a procesos con desgaste.** Si las fallas son más probables con la edad del equipo, los tiempos no son exponenciales y el proceso no es de Poisson.

:::figura[Error común: la llegada no está por ocurrir. Con tasa 1 y s = 2, los tiempos que ya superaron 2 todavía esperan en promedio 1 unidad más.]{componente="PointProcessTimeline"}
```yaml
modo: entre-llegadas
tasa: 1
espera: 2
llegadas: 2000
```
:::

## Conexiones

Caracteriza el [[proceso-de-poisson]] mediante la [[distribucion-exponencial]] y su [[propiedad-de-perdida-de-memoria]]. La suma de tiempos sigue la [[distribucion-de-erlang]], caso de la [[distribucion-gamma]], y la simulación usa el [[muestreo-por-transformada-inversa]]. La [[falacia-del-jugador]] es el error de pensar que una espera larga anuncia una llegada próxima.

## Formulario

:::formula[Ley de los tiempos entre llegadas]
$$
P(T_n > t) = e^{-\lambda t}, \qquad f_T(t) = \lambda e^{-\lambda t}
$$

- $T_n$: tiempo entre la llegada $n - 1$ y la $n$.
- $n$: número de la llegada.
- $\lambda$: tasa del proceso.
- $t$: tiempo, $t \ge 0$.
- $f_T$: densidad de los tiempos entre llegadas.
- $e$: base del logaritmo natural.
:::

:::formula[Pérdida de memoria]
$$
P(T > s + t \mid T > s) = P(T > t)
$$

- $T$: tiempo hasta la siguiente llegada.
- $s$: tiempo ya esperado.
- $t$: tiempo adicional.
- $P(\cdot \mid T > s)$: probabilidad condicionada a que ya pasaron $s$ unidades sin llegadas.
:::

:::formula[Instante de la llegada n]
$$
S_n = T_1 + \cdots + T_n \sim \operatorname{Gamma}(n, \lambda), \qquad \mathbb{E}[S_n] = \frac{n}{\lambda}
$$

- $S_n$: instante de la llegada $n$.
- $T_1, \dots, T_n$: tiempos entre llegadas sucesivas.
- $n$: número de llegadas.
- $\lambda$: tasa.
- $\operatorname{Gamma}(n, \lambda)$: gamma de forma $n$ y tasa $\lambda$.
- $\mathbb{E}[S_n]$: instante medio de la llegada $n$.
:::

:::formula[Simulación por transformada inversa]
$$
T = -\frac{\log U}{\lambda}
$$

- $T$: tiempo entre llegadas simulado.
- $U$: variable uniforme en $(0, 1)$.
- $\log$: logaritmo natural.
- $\lambda$: tasa.
:::
