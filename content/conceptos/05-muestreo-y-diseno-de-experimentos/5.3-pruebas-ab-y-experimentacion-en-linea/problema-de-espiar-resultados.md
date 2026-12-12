---
id: problema-de-espiar-resultados
titulo: Problema de espiar resultados (peeking)
titulo_en: Peeking problem
alias:
  - peeking
  - detención temprana
  - revisión continua de resultados
modulo: 5
submodulo: '5.3'
orden: 5
nivel: intermedio
prerrequisitos:
  - duracion-de-un-experimento
relaciones:
  - tipo: relacionado
    id: ley-del-logaritmo-iterado
etiquetas:
  - falsos positivos
  - valor p
  - detención temprana
  - experimentación en línea
resumen: >
  Revisar el valor p de una prueba A/B muchas veces y detenerla en cuanto baja de 0.05 eleva mucho la
  probabilidad de un falso positivo. El nivel de 5 % solo vale si se mira una sola vez, al final planeado.
formula: 'P\Big(\min_{k \le K} p_k < \alpha\Big) > \alpha \quad \text{para } K > 1'
visualizacion:
  componente: ABTestSimulator
  parametros:
    modo: espiar
    experimentos: 400
    revisiones: 20
    usuariosPorRevision: 500
    tasa: 0.1
referencias:
  - clave: kohavi
publicado: true
---

## Intuición

Un analista corre una prueba A/B planeada para tres semanas, pero revisa el tablero todos los días. Si algún día el valor p baja de 0.05, declara ganador y detiene la prueba. Parece razonable: si ya se ve la diferencia, ¿para qué esperar? El problema es que el valor p de una prueba sin efecto real no se queda quieto: sube y baja con cada nuevo grupo de usuarios. En una sola mirada cae debajo de 0.05 el 5 % de las veces, pero en veinte miradas tiene veinte oportunidades de cruzar el umbral, y lo hace con mucha más frecuencia.

Al **espiar resultados**, la probabilidad de declarar una diferencia que no existe puede pasar de 5 % a 25 % o más. El valor p no está mal calculado en cada día; lo que falla es la regla de decisión, que usa el umbral de una sola prueba en un procedimiento que hace muchas. Hay dos salidas: mirar una sola vez, al final planeado, o usar métodos secuenciales diseñados para mirar varias veces.

## Definición

:::definicion[Problema de espiar resultados]
Sea $p_k$ el valor p de una prueba calculado con los datos acumulados hasta la revisión $k$, con $k = 1, \dots, K$. Si la regla es detener y declarar diferencia en la primera revisión con $p_k < \alpha$, la probabilidad de error tipo I del procedimiento es
$$
P\Big(\min_{k \le K} p_k < \alpha \;\Big|\; H_0\Big),
$$
que es mayor que $\alpha$ para $K > 1$ y tiende a 1 cuando el número de revisiones crece sin límite.
:::

La razón es que los estadísticos acumulados $Z_1, \dots, Z_K$ están correlacionados pero no son idénticos: bajo la hipótesis nula forman una caminata aleatoria escalada, y la probabilidad de que una caminata salga alguna vez de la franja $\pm 1.96$ crece con el número de pasos. Con revisiones igualmente espaciadas y $\alpha = 0.05$, la probabilidad real de falso positivo es de aproximadamente 14 % con 5 revisiones, 19 % con 10 y 25 % con 20.

:::nota[Qué significa cada símbolo]
- $K$: número de revisiones; $k$: índice de cada revisión.
- $p_k$: valor p con los datos acumulados hasta la revisión $k$.
- $\alpha$: nivel de significancia nominal, por ejemplo 0.05.
- $H_0$: hipótesis de que la variante no tiene efecto.
- $Z_k$: estadístico de prueba acumulado en la revisión $k$.
:::

## Cómo usar la visualización

Cada línea es un experimento A/A (sin diferencia real) y muestra su valor p después de cada una de 20 revisiones; las líneas se vuelven rojas en cuanto cruzan 0.05. Al reproducir avanzan las revisiones y las lecturas comparan cuántos experimentos habrían declarado un falso ganador espiando contra cuántos lo hacen mirando solo al final.

Experimentos sugeridos:

- Al terminar, compara los dos conteos: espiando, la proporción de falsos positivos es varias veces 5 %.
- Reduce las revisiones a 1: los dos conteos coinciden y rondan el 5 %.
- Pon una mejora real de 10 %: espiando, las diferencias reales se detectan antes, pero el mismo procedimiento habría declarado ganador a uno de cada cuatro cambios sin efecto.

## Ejemplo

Un equipo corre 100 pruebas A/A, cada una con 20 revisiones de 500 usuarios.

1. Mirando solo al final, se esperan unos $100 \cdot 0.05 = 5$ falsos positivos.
2. Espiando en las 20 revisiones, se esperan unos $100 \cdot 0.25 = 25$ pruebas que en algún momento muestran $p < 0.05$.
3. Si el equipo detiene y lanza cada vez que eso ocurre, uno de cada cuatro lanzamientos de cambios inútiles se reportará como un éxito.
4. Con 5 revisiones en lugar de 20 el problema se reduce, pero no desaparece: unos 14 falsos positivos de cada 100.

:::figura[Una sola revisión al final: con el mismo número total de usuarios, la proporción de falsos positivos ronda el 5 % nominal.]{componente="ABTestSimulator"}
```yaml
modo: espiar
experimentos: 100
revisiones: 1
usuariosPorRevision: 10000
tasa: 0.1
```
:::

## Propiedades

- **La tasa de falsos positivos crece con el número de revisiones** y tiende a 1 si se revisa continuamente sin límite.
- **El valor p de cada día está bien calculado**; el error está en usarlo como criterio de detención repetido.
- **También afecta a las estimaciones:** las pruebas detenidas en cuanto cruzan el umbral exageran el efecto, porque se detienen justo en una fluctuación favorable.
- **Las pruebas secuenciales** ajustan los umbrales para mantener el error tipo I total en $\alpha$.

:::figura[Propiedad del número de revisiones: con 5 revisiones, el exceso de falsos positivos es menor que con 20, pero sigue por encima de 5 %.]{componente="ABTestSimulator"}
```yaml
modo: espiar
experimentos: 100
revisiones: 5
usuariosPorRevision: 2000
tasa: 0.1
```
:::

## Errores comunes

- **"Solo miro, no decido":** si mirar puede llevar a detener, ya es una decisión.
- **Creer que con muchos usuarios el problema desaparece:** depende del número de revisiones, no del tamaño de la muestra.
- **Corregir solo bajando el umbral a ojo** (por ejemplo 0.01): reduce el problema sin controlarlo; las fronteras secuenciales lo hacen de forma exacta.

:::figura[Error de creer que con muchos usuarios el problema desaparece: con 5000 usuarios por revisión, diez veces más, la proporción de falsos positivos al espiar en 20 revisiones sigue siendo varias veces 5 %.]{componente="ABTestSimulator"}
```yaml
modo: espiar
experimentos: 400
revisiones: 20
usuariosPorRevision: 5000
tasa: 0.1
```
:::

## Conexiones

Espiar resultados rompe la [[duracion-de-un-experimento|duración planeada]] de una prueba y es la razón de ser de las pruebas secuenciales. Que una caminata aleatoria termine cruzando cualquier franja fija es la idea detrás de la [[ley-del-logaritmo-iterado]]. Es un caso particular del problema de las comparaciones múltiples: cada revisión es una prueba más.

## Formulario

:::formula[Error tipo I al espiar]
$$
P\Big(\min_{k \le K} p_k < \alpha \;\Big|\; H_0\Big) > \alpha \quad \text{si } K > 1
$$

- $P(\cdot \mid H_0)$: probabilidad cuando no hay efecto real; $H_0$: hipótesis nula.
- $p_k$: valor p en la revisión $k$; $K$: número de revisiones; $\alpha$: nivel de significancia.
:::

:::formula[Estadístico acumulado]
$$
Z_k = \frac{\hat{p}_{B,k} - \hat{p}_{A,k}}{\operatorname{EE}_k}
$$

- $Z_k$: estadístico en la revisión $k$.
- $\hat{p}_{A,k}$, $\hat{p}_{B,k}$: tasas con los datos hasta la revisión $k$; $\operatorname{EE}_k$: su error estándar.
:::

:::formula[Falsos positivos esperados en muchas pruebas]
$$
\mathbb{E}[\text{falsos positivos}] = m \cdot P\Big(\min_{k \le K} p_k < \alpha \;\Big|\; H_0\Big)
$$

- $\mathbb{E}[\cdot]$: esperanza; $m$: número de pruebas sin efecto real.
- $P(\cdot \mid H_0)$: probabilidad de declarar diferencia en alguna de las $K$ revisiones, con $p_k$ el valor p de la revisión $k$ y $\alpha$ el nivel.
:::
