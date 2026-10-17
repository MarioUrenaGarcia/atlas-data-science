---
id: caminata-simetrica-y-asimetrica
titulo: Caminata simétrica y asimétrica
titulo_en: Symmetric and asymmetric random walk
alias:
  - caminata con deriva
  - caminata sesgada
  - juego justo y juego desfavorable
modulo: 10
submodulo: '10.2'
orden: 2
nivel: basico
prerrequisitos:
  - caminata-aleatoria-simple
etiquetas:
  - caminatas aleatorias
  - deriva
  - juego justo
  - ventaja de la casa
resumen: >
  La caminata es simétrica si p = 1/2 y asimétrica si no. La asimetría produce una deriva n(2p - 1)
  que crece como n, mientras las fluctuaciones crecen como √n, así que a la larga domina la deriva.
formula: '\mathbb{E}[S_n] = n(2p - 1), \qquad \sqrt{\operatorname{Var}(S_n)} = 2\sqrt{npq}'
visualizacion:
  componente: RandomWalkLab
  parametros:
    modo: sesgo
    p: 0.55
    pasos: 200
    trayectorias: 60
referencias:
  - clave: ross-procesos
  - clave: ross-probabilidad
publicado: true
---

## Intuición

En un juego de volados con una moneda equilibrada, ganar o perder un peso es igual de probable y la ganancia acumulada sube y baja sin tendencia: es una caminata simétrica. En la ruleta de un casino, la apuesta a rojo gana un poco menos de la mitad de las veces. La diferencia parece pequeña, pero cambia todo a la larga.

La razón es una carrera entre dos escalas. La ventaja de la casa se acumula en forma proporcional al número de apuestas: con un sesgo de tres centésimas, cada 100 apuestas el jugador pierde en promedio 6 pesos. La suerte, en cambio, solo crece como la raíz cuadrada del número de apuestas. Al principio la suerte domina y cualquier jugador puede ir ganando; después de miles de apuestas, la deriva se come a la suerte y casi todos los jugadores están abajo.

La caminata simétrica es especial justamente porque no tiene deriva: no favorece a nadie, se comporta igual reflejada en un espejo y regresa al punto de partida una y otra vez. La asimétrica se aleja de manera definitiva en la dirección del sesgo.

## Definición

:::definicion[Caminata simétrica y asimétrica]
La caminata aleatoria simple $S_n = \xi_1 + \cdots + \xi_n$ con $P(\xi_i = 1) = p$ es **simétrica** si $p = \tfrac12$ y **asimétrica** si $p \ne \tfrac12$. En el caso asimétrico, la **deriva** por paso es
$$
\mathbb{E}[\xi_i] = p - q = 2p - 1,
$$
y la deriva acumulada es $\mathbb{E}[S_n] = n(2p - 1)$.
:::

En ambos casos $\operatorname{Var}(S_n) = 4npq$. El cociente entre la deriva y la desviación estándar,
$$
\frac{\mathbb{E}[S_n]}{\sqrt{\operatorname{Var}(S_n)}} = \frac{(2p-1)\sqrt{n}}{2\sqrt{pq}},
$$
crece como $\sqrt{n}$ si $p \ne \tfrac12$: la deriva acaba dominando.

:::nota[Qué significa cada símbolo]
- $S_n$: posición, o ganancia acumulada, después de $n$ pasos.
- $\xi_i$: paso $i$, igual a $+1$ o $-1$.
- $p$: probabilidad de subir; $q = 1 - p$ la de bajar.
- $2p - 1$: deriva por paso, el valor esperado de un paso.
- $n(2p-1)$: deriva acumulada tras $n$ pasos.
- $4npq$: varianza de $S_n$.
:::

## Cómo usar la visualización

Se dibujan muchas caminatas que avanzan juntas. La línea punteada central es la deriva $n(2p - 1)$ y la banda que la rodea, la deriva más y menos dos desviaciones estándar. La banda gris marca $\pm 2\sqrt{n}$, la de la caminata simétrica, como referencia. Las lecturas muestran la deriva, la desviación, su cociente y la fracción de caminatas arriba de 0 junto con la probabilidad exacta.

Los controles fijan $p$, el número de pasos y el número de trayectorias.

Experimentos sugeridos:

- Con $p = 0.5$, observa que la banda de color coincide con la gris y que cerca de la mitad de las caminatas está arriba de 0 en todo momento.
- Con $p = 0.55$, observa que al principio muchas caminatas están abajo de 0 y que al final casi todas están arriba: el cociente deriva entre desviación crece.
- Baja $p$ a 0.47 y sube los pasos a 500: la fracción arriba de 0 cae a cerca de 0.08.

## Ejemplo

En un juego de casino un jugador gana un peso con probabilidad $p = 0.47$ y lo pierde con probabilidad $0.53$, y apuesta 500 veces.

1. Deriva por apuesta: $2(0.47) - 1 = -0.06$ pesos.
2. Ganancia esperada: $\mathbb{E}[S_{500}] = 500 \cdot (-0.06) = -30$ pesos.
3. Desviación estándar: $2\sqrt{500 \cdot 0.47 \cdot 0.53} = 2\sqrt{124.6} = 22.3$ pesos.
4. Con la aproximación normal, $P(S_{500} > 0) \approx P(Z > 30/22.3) = P(Z > 1.34) = 0.09$; el cálculo exacto con la binomial da 0.083.
5. Tras 100 apuestas la deriva es $-6$ y la desviación 9.98: $P(S_{100} > 0)$ es cercana a 0.24. A corto plazo la suerte compite con la ventaja de la casa; a largo plazo no.

:::figura[El ejemplo del casino: 500 apuestas con p = 0.47. La banda baja con pendiente -0.06 y al final solo 8 % de los jugadores va ganando.]{componente="RandomWalkLab"}
```yaml
modo: sesgo
p: 0.47
pasos: 500
trayectorias: 120
```
:::

## Propiedades

- **Simetría.** Si $p = \tfrac12$, $\{-S_n\}$ tiene la misma ley que $\{S_n\}$; en particular $P(S_n > 0) = P(S_n < 0)$.
- **Ley fuerte.** $S_n / n \to 2p - 1$ casi seguramente: la caminata asimétrica se va a $+\infty$ o a $-\infty$ y la simétrica no tiene dirección preferida.
- **Recurrencia.** La simétrica regresa al origen infinitas veces con probabilidad 1; la asimétrica regresa solo un número finito de veces.
- **Martingalas asociadas.** $S_n$ es una martingala si $p = \tfrac12$; en general lo son $S_n - n(2p-1)$ y $(q/p)^{S_n}$.
- **Escalas.** La deriva crece como $n$ y la dispersión como $\sqrt{n}$; para que la deriva supere a dos desviaciones hacen falta del orden de $16pq/(2p-1)^2$ pasos.

:::figura[Propiedad de simetría: con p = 0.5 la banda de la caminata coincide con la de referencia y la mitad de las trayectorias queda a cada lado.]{componente="RandomWalkLab"}
```yaml
modo: sesgo
p: 0.5
pasos: 300
trayectorias: 80
```
:::

:::figura[Propiedad de las escalas: con p = 0.6 la deriva 0.2 n rebasa a las dos desviaciones desde unos 100 pasos.]{componente="RandomWalkLab"}
```yaml
modo: sesgo
p: 0.6
pasos: 300
trayectorias: 80
```
:::

## Errores comunes

- **Pensar que un sesgo pequeño no importa.** Con $p = 0.51$ hacen falta unos 10000 pasos para que la deriva supere a dos desviaciones, pero a partir de ahí la ventaja es casi segura.
- **Esperar ver la deriva en pocas observaciones.** Con 100 pasos y $p = 0.55$, alrededor de 18 % de las caminatas sigue en 0 o abajo.
- **Creer que en un juego justo se recuperan las pérdidas a corto plazo.** La caminata simétrica regresa al origen con probabilidad 1, pero el tiempo de espera puede ser enorme.

:::figura[Error común: un sesgo pequeño no se ve en pocas apuestas. Con p = 0.51 y 500 pasos la banda de color casi coincide con la gris.]{componente="RandomWalkLab"}
```yaml
modo: sesgo
p: 0.51
pasos: 500
trayectorias: 100
```
:::

## Conexiones

Clasifica la [[caminata-aleatoria-simple]] según su deriva. El comportamiento a largo plazo es el de la [[ley-fuerte-de-los-grandes-numeros]] aplicada a los pasos, y la [[paradoja-de-san-petersburgo]] y el [[problema-de-la-ruina-del-jugador]] estudian juegos justos y desfavorables. La [[falacia-del-jugador]] es la creencia errónea de que una racha mala debe compensarse en una caminata simétrica.

## Formulario

:::formula[Deriva]
$$
\mathbb{E}[S_n] = n(2p - 1)
$$

- $S_n$: posición o ganancia acumulada tras $n$ pasos.
- $n$: número de pasos.
- $p$: probabilidad de subir.
- $2p - 1$: valor esperado de cada paso.
:::

:::formula[Desviación estándar]
$$
\sqrt{\operatorname{Var}(S_n)} = 2\sqrt{npq}
$$

- $\operatorname{Var}(S_n)$: varianza de la posición.
- $n$: número de pasos.
- $p$: probabilidad de subir; $q = 1 - p$, de bajar.
:::

:::formula[Cociente entre deriva y dispersión]
$$
\frac{\mathbb{E}[S_n]}{\sqrt{\operatorname{Var}(S_n)}} = \frac{(2p - 1)\sqrt{n}}{2\sqrt{pq}}
$$

- $S_n$: posición tras $n$ pasos.
- $p$, $q$: probabilidades de subir y bajar.
- $n$: número de pasos; el cociente crece como $\sqrt{n}$ cuando $p \ne \tfrac12$.
:::

:::formula[Pasos para que la deriva supere dos desviaciones]
$$
n > \frac{16\,pq}{(2p - 1)^2}
$$

- $n$: número de pasos.
- $p$, $q$: probabilidades de subir y bajar.
- Se obtiene de $|2p - 1|\,n > 2 \cdot 2\sqrt{npq}$.
:::

:::formula[Simetría]
$$
\{S_n\} \overset{d}{=} \{-S_n\} \quad \text{si } p = \tfrac12
$$

- $\{S_n\}$: la caminata completa.
- $\{-S_n\}$: la caminata reflejada en el eje horizontal.
- $\overset{d}{=}$: misma ley como proceso.
- $p$: probabilidad de subir.
:::
